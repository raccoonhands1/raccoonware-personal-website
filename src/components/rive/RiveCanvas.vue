<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { Rive, RuntimeLoader, Layout, Fit, Alignment, type StateMachineInput } from '@rive-app/canvas'
import riveWasmUrl from '@rive-app/canvas/rive.wasm?url'

// Self-host the WASM instead of letting the runtime pull a matching build off
// unpkg at load time — no CDN round trip, no version skew.
RuntimeLoader.setWasmUrl(riveWasmUrl)

const props = withDefaults(defineProps<{
  /** URL of the .riv file — put files in /public and pass e.g. "/hero.riv" */
  src: string
  artboard?: string
  /** Omit to play the artboard's first state machine. */
  stateMachine?: string
  animations?: string | string[]
  autoplay?: boolean
  fit?: keyof typeof Fit
  alignment?: keyof typeof Alignment
  /** Bind the artboard's default view model instance (needed for data binding). */
  autoBind?: boolean
  /**
   * Bind a named view model instead of the artboard default. Needed when a
   * file declares several and autoBind picks the wrong one.
   */
  viewModel?: string
  /** Log the file's view models and their properties on load. */
  debugBindings?: boolean
  /**
   * Re-dispatch pointer moves from anywhere on the page onto the canvas, so a
   * mouse-following artboard keeps tracking once the cursor leaves it.
   */
  forwardPointer?: boolean
}>(), {
  autoplay: true,
  fit: 'Contain',
  alignment: 'Center',
  autoBind: true,
  forwardPointer: false,
  debugBindings: false,
})

const emit = defineEmits<{
  /** Fires once loaded, with the instance and the artboard's width / height. */
  load: [rive: Rive, aspect: number]
  error: [err: unknown]
}>()

const canvas = ref<HTMLCanvasElement | null>(null)
const rive = shallowRef<Rive | null>(null)

let observer: ResizeObserver | null = null

/**
 * How far from the canvas centre a relayed pointer may land, in canvas
 * half-sizes. Pointer positions from across the page are eased toward this
 * limit (tanh), so close to the art the tracking is 1:1 and far away the
 * face turns toward the cursor without being dragged apart.
 */
const REACH = 1.6

function soften(offset: number, half: number) {
  if (!half) return offset
  return REACH * half * Math.tanh(offset / (REACH * half))
}

/** Last real pointer position, so a scroll can re-aim without a move. */
let lastX: number | null = null
let lastY = 0

function sendPointer() {
  if (!canvas.value || lastX === null) return
  const r = canvas.value.getBoundingClientRect()
  const cx = r.left + r.width / 2
  const cy = r.top + r.height / 2
  canvas.value.dispatchEvent(new MouseEvent('mousemove', {
    clientX: cx + soften(lastX - cx, r.width / 2),
    clientY: cy + soften(lastY - cy, r.height / 2),
    bubbles: false,
  }))
}

function relayPointer(event: MouseEvent) {
  // Ignore the synthetic events we dispatch ourselves, or we'd loop forever.
  if (!event.isTrusted) return
  lastX = event.clientX
  lastY = event.clientY
  sendPointer()
}

// Scrolling moves the art under a still cursor, so re-send the last
// position (once per frame) whenever the page scrolls or resizes.
let resendQueued = false
function resendPointer() {
  if (resendQueued) return
  resendQueued = true
  requestAnimationFrame(() => {
    resendQueued = false
    sendPointer()
  })
}

function teardown() {
  window.removeEventListener('mousemove', relayPointer)
  window.removeEventListener('scroll', resendPointer)
  window.removeEventListener('resize', resendPointer)
  observer?.disconnect()
  observer = null
  rive.value?.cleanup()
  rive.value = null
  scrubbed.clear()
}

function mount() {
  if (!canvas.value) return
  teardown()

  const instance = new Rive({
    src: props.src,
    canvas: canvas.value,
    artboard: props.artboard,
    stateMachine: props.stateMachine,
    animations: props.animations,
    // With nothing named, the runtime would auto-play the first *linear*
    // animation on top of the state machine started in onLoad, so the same
    // timeline ran twice. Start paused and let onLoad pick the state machine.
    autoplay: props.autoplay && !!(props.stateMachine || props.animations),
    autoBind: props.autoBind,
    layout: new Layout({ fit: Fit[props.fit], alignment: Alignment[props.alignment] }),
    onLoad: () => {
      // Match the drawing buffer to the CSS size * DPR so art stays crisp.
      instance.resizeDrawingSurfaceToCanvas()
      // Without a named state machine Rive plays the first linear animation,
      // and data-binding triggers then have nothing to drive. Start the first
      // state machine explicitly (singular — the array form is deprecated).
      if (!props.stateMachine && !props.animations && props.autoplay) {
        const first = instance.stateMachineNames[0]
        if (first) instance.play(first)
        else if (props.debugBindings) {
          console.warn(
            `[rive] artboard "${props.artboard ?? '(default)'}" has no state ` +
            'machine — view-model triggers cannot drive it.',
          )
        }
      }
      if (props.viewModel) bindNamedViewModel(instance, props.viewModel)
      if (props.debugBindings) describeBindings(instance)
      if (props.forwardPointer) {
        window.addEventListener('mousemove', relayPointer)
        window.addEventListener('scroll', resendPointer, { passive: true })
        window.addEventListener('resize', resendPointer)
      }
      const { maxX, maxY } = instance.bounds
      emit('load', instance, maxY ? maxX / maxY : 1)
    },
    onLoadError: (err) => emit('error', err),
  })

  rive.value = instance

  observer = new ResizeObserver(() => instance.resizeDrawingSurfaceToCanvas())
  observer.observe(canvas.value)
}

onMounted(mount)
onBeforeUnmount(teardown)

watch(() => [props.src, props.artboard, props.stateMachine, props.animations], mount)

/** Look up a state machine input by name, e.g. to drive a hover/scroll value. */
function input(name: string, stateMachine?: string): StateMachineInput | undefined {
  const machine = stateMachine
    ?? props.stateMachine
    ?? rive.value?.stateMachineNames[0]
  if (!rive.value || !machine) return undefined
  return rive.value.stateMachineInputs(machine)?.find((i) => i.name === name)
}

function bindNamedViewModel(instance: Rive, name: string) {
  const vm = instance.viewModelByName(name)
  const vmi = vm?.defaultInstance() ?? vm?.instance()
  if (vmi) instance.bindViewModelInstance(vmi)
  else console.warn(`[rive] no view model named "${name}" in ${props.src}`)
}

/** Print what the loaded artboard actually exposes — flat, not collapsed. */
function describeBindings(instance: Rive) {
  const tag = `[rive ${props.artboard ?? '(default)'}]`
  console.log(`${tag} state machines:`, JSON.stringify(instance.stateMachineNames))

  const root = instance.viewModelInstance
  console.log(`${tag} bound view model instance:`, root ? 'yes' : 'NONE')
  for (const name of ['in', 'out']) {
    console.log(`${tag} trigger "${name}":`, root?.trigger(name) ? 'found' : 'not found')
  }

  for (const name of ['ViewmodelTransition', 'ViewModel1']) {
    const vm = instance.viewModelByName(name)
    if (!vm) {
      console.log(`${tag} view model "${name}": absent`)
      continue
    }
    const props_ = vm.properties.map((p) => `${(p as { name?: string }).name}`)
    console.log(`${tag} view model "${name}" properties:`, JSON.stringify(props_))
  }
}

/**
 * Fire a trigger declared on the artboard's view model (data binding), as
 * opposed to a state machine input. Rive marks Rive-events deprecated in
 * favour of this, so bolt-style transitions should come through here.
 */
function fire(name: string): boolean {
  const root = rive.value?.viewModelInstance
  if (!root) {
    console.warn(`[rive] fire("${name}") — nothing bound; is autoBind on?`)
    return false
  }

  // trigger() takes a path, so a property on a nested view model is reachable
  // as "<nested>/<name>". Try the root first, then one level down.
  const direct = root.trigger(name)
  if (direct) {
    direct.trigger()
    return true
  }

  for (const prefix of ['ViewmodelTransition', 'ViewModel1']) {
    const nested = root.trigger(`${prefix}/${name}`)
    if (nested) {
      nested.trigger()
      return true
    }
  }

  console.warn(
    `[rive] fire("${name}") — no such trigger on the bound view model. ` +
    'Re-render with debug-bindings to list what is available.',
  )
  return false
}

/**
 * Write a number property on the view model. This is how a timeline gets
 * scrubbed: the state machine consumes the number (a 1D blend state, or a
 * transition's condition), rather than calling the deprecated scrub().
 */
function setNumber(name: string, value: number): boolean {
  const root = rive.value?.viewModelInstance
  if (!root) return false

  const direct = root.number(name)
  if (direct) {
    direct.value = value
    return true
  }

  for (const prefix of ['ViewmodelTransition', 'ViewModel1']) {
    const nested = root.number(`${prefix}/${name}`)
    if (nested) {
      nested.value = value
      return true
    }
  }
  return false
}

/** Set a colour property on the view model, so the page owns the palette. */
function setColor(name: string, hex: string): boolean {
  const prop = rive.value?.viewModelInstance?.color(name)
  if (!prop) return false
  const n = parseInt(hex.replace('#', ''), 16)
  prop.rgb((n >> 16) & 255, (n >> 8) & 255, n & 255)
  return true
}

/**
 * Hold a linear animation (outside the state machine) at a given time, in
 * seconds — e.g. to drive it from scroll. It's instanced paused on first use;
 * the runtime applies a scrub once, and the value sticks as long as nothing
 * else keys the same properties.
 */
const scrubbed = new Set<string>()
function scrub(name: string, seconds: number) {
  const r = rive.value
  if (!r) return
  if (!scrubbed.has(name)) {
    // pause() instances the animation (paused) but also tears down the
    // canvas's pointer listeners and never re-registers them — which is what
    // stopped the cat's eyes following the cursor. play() on the state
    // machines that were already running re-registers them without
    // restarting anything.
    const running = r.playingStateMachineNames
    r.pause(name)
    if (running.length) r.play(running)
    scrubbed.add(name)
  }
  r.scrub(name, seconds)
}

defineExpose({ rive, input, fire, setNumber, setColor, scrub })
</script>

<template>
  <canvas ref="canvas" class="rive-canvas" />
</template>

<style scoped>
.rive-canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
