
export enum ExerciseCategory {
  CHEST = '가슴',
  BACK = '등',
  LEGS_FRONT = '하체 전면',
  LEGS_BACK = '하체 후면',
  SHOULDERS = '어깨',
  ARMS_FRONT = '팔 전면',
  ARMS_BACK = '팔 후면',
  CORE = '코어',
  CARDIO = '유산소'
}

export interface SetInfo {
  id: string;
  weight: number;
  reps: number;
  isWarmup: boolean;
  isCompleted: boolean;
}

export interface Exercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  imageUrl: string;
  targetMuscle?: string;
  description?: string;
}

export interface RoutineExercise {
  id: string;
  exerciseId: string;
  sets: SetInfo[];
  restTime: number;
}

export interface Routine {
  id: string;
  name: string;
  exercises: RoutineExercise[];
}

export interface LogEntry {
  id: string;
  exerciseId: string;
  sets: SetInfo[];
}

export interface WorkoutHistory {
  id: string;
  routineId?: string;
  routineName: string;
  date: string; 
  totalVolume: number;
  duration: number;
  entries: LogEntry[]; 
}
