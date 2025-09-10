interface PlayingTrack {
    url: URL;
    source: AudioBufferSourceNode;
    id: string;
}

export class AudioHandler {
    private playing: Map<string, PlayingTrack> = new Map();
    private bufferCache: Map<string, AudioBuffer> = new Map();
    private gainNode: GainNode;
    private audioContext: AudioContext;
    private trackCounter = 0;

    constructor() {
        this.audioContext = new (window.AudioContext)();
        this.gainNode = this.audioContext.createGain();
        this.gainNode.connect(this.audioContext.destination);
    }

    /**
    *@returns trackId as an identifier to interface with that audio
    */
    async play(url: URL, loop: boolean = false): Promise<string | null> {
        try {
            if (this.audioContext.state === 'suspended') {
                await this.audioContext.resume();
            }

            const buffer = await this.getAudioBuffer(url);
            const source = this.audioContext.createBufferSource();
            const trackId = `track_${this.trackCounter++}`;

            source.buffer = buffer;
            source.loop = loop;
            source.connect(this.gainNode);

            const track: PlayingTrack = { url, source, id: trackId };
            this.playing.set(trackId, track);

            source.onended = () => {
                this.playing.delete(trackId);
            };

            source.start();
            return trackId;
        } catch (error) {
            console.error('Failed to play audio:', error);
            return null;
        }
    }

    stop(url: URL): void {
        const tracksToStop = Array.from(this.playing.values()).filter(track =>
            track.url.href === url.href
        );

        tracksToStop.forEach(track => {
            track.source.stop();
            this.playing.delete(track.id);
        });
    }

    stopById(trackId: string): void {
        const track = this.playing.get(trackId);
        if (track) {
            track.source.stop();
            this.playing.delete(trackId);
        }
    }

    stopAll(): void {
        this.playing.forEach(track => {
            track.source.stop();
        });
        this.playing.clear();
    }

    isPlaying(url: URL): boolean {
        return Array.from(this.playing.values()).some(track =>
            track.url.href === url.href
        );
    }

    getPlayingCount(url?: URL): number {
        if (url) {
            return Array.from(this.playing.values()).filter(track =>
                track.url.href === url.href
            ).length;
        }
        return this.playing.size;
    }

    setVolume(volume: number): void {
        this.gainNode.gain.value = Math.max(0, Math.min(1, volume));
    }

    private async getAudioBuffer(url: URL): Promise<AudioBuffer> {
        const urlString = url.href;

        if (this.bufferCache.has(urlString)) {
            return this.bufferCache.get(urlString)!;
        }

        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Failed to fetch audio: ${response.status}`);
        }

        const arrayBuffer = await response.arrayBuffer();
        const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);

        this.bufferCache.set(urlString, audioBuffer);
        return audioBuffer;
    }

    dispose(): void {
        this.stopAll();
        this.bufferCache.clear();
        this.audioContext.close();
    }
}
