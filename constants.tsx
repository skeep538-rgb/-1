
import { Exercise, ExerciseCategory } from './types';

export const EXERCISE_LIST: Exercise[] = [
  // 가슴
  { id: 'c1', name: '바벨 벤치 프레스', category: ExerciseCategory.CHEST, imageUrl: '' },
  { id: 'c2', name: '덤벨 벤치 프레스', category: ExerciseCategory.CHEST, imageUrl: '' },
  { id: 'c3', name: '인클라인 덤벨 프레스', category: ExerciseCategory.CHEST, imageUrl: '' },
  { id: 'c4', name: '펙 덱 플라이', category: ExerciseCategory.CHEST, imageUrl: '' },
  { id: 'c5', name: '딥스 (가슴)', category: ExerciseCategory.CHEST, imageUrl: '' },
  
  // 등
  { id: 'b1', name: '렛 풀 다운', category: ExerciseCategory.BACK, imageUrl: '' },
  { id: 'b2', name: '시티드 로우', category: ExerciseCategory.BACK, imageUrl: '' },
  { id: 'b3', name: '원 암 덤벨 로우', category: ExerciseCategory.BACK, imageUrl: '' },
  { id: 'b4', name: '풀업', category: ExerciseCategory.BACK, imageUrl: '' },
  { id: 'b5', name: '바벨 로우', category: ExerciseCategory.BACK, imageUrl: '' },
  { id: 'b6', name: '데드리프트', category: ExerciseCategory.BACK, imageUrl: '' },

  // 하체 전면
  { id: 'lf1', name: '바벨 스쿼트', category: ExerciseCategory.LEGS_FRONT, imageUrl: '' },
  { id: 'lf2', name: '레그 프레스', category: ExerciseCategory.LEGS_FRONT, imageUrl: '' },
  { id: 'lf3', name: '레그 익스텐션', category: ExerciseCategory.LEGS_FRONT, imageUrl: '' },
  { id: 'lf4', name: '런지', category: ExerciseCategory.LEGS_FRONT, imageUrl: '' },
  { id: 'lf5', name: '고블릿 스쿼트', category: ExerciseCategory.LEGS_FRONT, imageUrl: '' },

  // 하체 후면
  { id: 'lb1', name: '레그 컬', category: ExerciseCategory.LEGS_BACK, imageUrl: '' },
  { id: 'lb2', name: '루마니안 데드리프트', category: ExerciseCategory.LEGS_BACK, imageUrl: '' },
  { id: 'lb3', name: '스티프 레그 데드리프트', category: ExerciseCategory.LEGS_BACK, imageUrl: '' },
  { id: 'lb4', name: '힙 쓰러스터', category: ExerciseCategory.LEGS_BACK, imageUrl: '' },
  { id: 'lb5', name: '굿모닝', category: ExerciseCategory.LEGS_BACK, imageUrl: '' },

  // 어깨
  { id: 's1', name: '오버헤드 프레스', category: ExerciseCategory.SHOULDERS, imageUrl: '' },
  { id: 's2', name: '사이드 레터럴 레이즈', category: ExerciseCategory.SHOULDERS, imageUrl: '' },
  { id: 's3', name: '덤벨 숄더 프레스', category: ExerciseCategory.SHOULDERS, imageUrl: '' },
  { id: 's4', name: '페이스 풀', category: ExerciseCategory.SHOULDERS, imageUrl: '' },
  { id: 's5', name: '벤트오버 레이즈', category: ExerciseCategory.SHOULDERS, imageUrl: '' },

  // 팔 전면 (이두)
  { id: 'af1', name: '바벨 컬', category: ExerciseCategory.ARMS_FRONT, imageUrl: '' },
  { id: 'af2', name: '덤벨 컬', category: ExerciseCategory.ARMS_FRONT, imageUrl: '' },
  { id: 'af3', name: '해머 컬', category: ExerciseCategory.ARMS_FRONT, imageUrl: '' },
  { id: 'af4', name: '프리처 컬', category: ExerciseCategory.ARMS_FRONT, imageUrl: '' },

  // 팔 후면 (삼두)
  { id: 'ab1', name: '트라이셉스 푸쉬다운', category: ExerciseCategory.ARMS_BACK, imageUrl: '' },
  { id: 'ab2', name: '라잉 트라이셉스 익스텐션', category: ExerciseCategory.ARMS_BACK, imageUrl: '' },
  { id: 'ab3', name: '오버헤드 익스텐션', category: ExerciseCategory.ARMS_BACK, imageUrl: '' },
  { id: 'ab4', name: '클로즈 그립 벤치 프레스', category: ExerciseCategory.ARMS_BACK, imageUrl: '' },

  // 코어
  { id: 'cr1', name: '플랭크', category: ExerciseCategory.CORE, imageUrl: '' },
  { id: 'cr2', name: '크런치', category: ExerciseCategory.CORE, imageUrl: '' },
  { id: 'cr3', name: '레그 레이즈', category: ExerciseCategory.CORE, imageUrl: '' },
  { id: 'cr4', name: '러시안 트위스트', category: ExerciseCategory.CORE, imageUrl: '' },
];

export const INITIAL_ROUTINE: any = {
  id: 'default-1',
  name: '기초 상체 루틴',
  exercises: [
    {
      id: 're-1',
      exerciseId: 'c1',
      restTime: 60,
      sets: [{ id: 's1', weight: 40, reps: 10, isWarmup: false, isCompleted: false }]
    },
    {
      id: 're-2',
      exerciseId: 'b1',
      restTime: 60,
      sets: [{ id: 's2', weight: 35, reps: 12, isWarmup: false, isCompleted: false }]
    }
  ]
};
