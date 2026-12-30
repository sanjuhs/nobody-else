/** The few names of @mediapipe/tasks-vision that are used here. */
export interface FaceResult { faceBlendshapes?: { categories: { categoryName: string; score: number }[] }[]; facialTransformationMatrixes?: { data: number[] }[] }
export class FaceLandmarker { static createFromOptions(files: { wasmLoaderPath: string; wasmBinaryPath: string }, options: object): Promise<FaceLandmarker>; detectForVideo(frame: ImageBitmap, t: number): FaceResult; close(): void }
