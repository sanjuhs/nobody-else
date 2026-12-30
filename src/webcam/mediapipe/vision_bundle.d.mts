/** The few names of @mediapipe/tasks-vision that are used here. */
export interface FaceResult { faceLandmarks?: { x: number; y: number; z: number }[][]; faceBlendshapes?: { categories: { categoryName: string; score: number }[] }[]; facialTransformationMatrixes?: { data: number[] }[] }
export interface HandResult { landmarks: { x: number; y: number; z: number }[][]; worldLandmarks: { x: number; y: number; z: number }[][]; handedness: { categoryName: string; score: number }[][] }
export class HandLandmarker { static createFromOptions(files: { wasmLoaderPath: string; wasmBinaryPath: string }, options: object): Promise<HandLandmarker>; detectForVideo(frame: ImageBitmap, t: number): HandResult; close(): void }
export class FaceLandmarker { static createFromOptions(files: { wasmLoaderPath: string; wasmBinaryPath: string }, options: object): Promise<FaceLandmarker>; detectForVideo(frame: ImageBitmap, t: number): FaceResult; close(): void }
