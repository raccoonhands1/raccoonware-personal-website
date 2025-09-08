import { getProject } from '@theatre/core'
import studio from '@theatre/studio'

export const setupTheater = () => {
    const config = {};
    const theater = getProject('raccoonwarePersonalSite', config);
    studio.initialize();

    return theater;
}
