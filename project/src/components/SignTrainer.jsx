import React, { useState } from 'react';
import {
  Trophy,
  Flame,
  Target,
  Star,
  Lock,
  CheckCircle2,
  Play,
  ChevronRight,
  Zap,
  BookOpen,
  Award,
  TrendingUp,
} from 'lucide-react';

const SignTrainer = () => {
  const [activeLesson, setActiveLesson] = useState(null);

  const stats = {
    streak: 12,
    totalLessons: 48,
    completedLessons: 32,
    points: 2840,
    level: 'Intermediate',
  };

  const achievements = [
    { id: 1, title: 'First Steps', desc: 'Complete your first lesson', icon: Star, unlocked: true, color: 'from-amber-400 to-orange-500' },
    { id: 2, title: 'Week Warrior', desc: '7 day streak', icon: Flame, unlocked: true, color: 'from-red-400 to-rose-500' },
    { id: 3, title: 'Sign Master', desc: 'Complete 50 lessons', icon: Trophy, unlocked: false, color: 'from-violet-400 to-purple-500' },
    { id: 4, title: 'Speed Demon', desc: 'Finish a lesson in under 2 min', icon: Zap, unlocked: false, color: 'from-cyan-400 to-sky-500' },
  ];

  const lessons = [
    {
      id: 1,
      title: 'Alphabet Basics',
      desc: 'Learn the ASL alphabet',
      progress: 100,
      total: 26,
      completed: 26,
      icon: BookOpen,
      color: 'from-sky-500 to-blue-600',
      locked: false,
    },
    {
      id: 2,
      title: 'Numbers 1-20',
      desc: 'Counting in sign language',
      progress: 80,
      total: 20,
      completed: 16,
      icon: Target,
      color: 'from-violet-500 to-purple-600',
      locked: false,
    },
    {
      id: 3,
      title: 'Common Greetings',
      desc: 'Everyday greetings and phrases',
      progress: 45,
      total: 15,
      completed: 7,
      icon: Zap,
      color: 'from-emerald-500 to-teal-600',
      locked: false,
    },
    {
      id: 4,
      title: 'Family Members',
      desc: 'Signs for family relations',
      progress: 0,
      total: 12,
      completed: 0,
      icon: Trophy,
      color: 'from-rose-500 to-pink-600',
      locked: true,
    },
    {
      id: 5,
      title: 'Food & Drinks',
      desc: 'Common food vocabulary',
      progress: 0,
      total: 18,
      completed: 0,
      icon: Award,
      color: 'from-amber-500 to-orange-600',
      locked: true,
    },
  ];

  return (
    <div className="page-enter px-5 py-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Sign Trainer</h1>
          <p className="text-sm text-[var(--text-secondary)]">Master sign language step by step</p>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-soft">
          <Trophy className="h-6 w-6" />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="mb-8 grid grid-cols-2 gap-4">
        <div className="glass-card p-4 flex flex-col items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 to-red-500 text-white">
            <Flame className="h-5 w-5" />
          </div>
          <p className="text-2xl font-bold text-[var(--text-primary)]">{stats.streak}</p>
          <p className="text-xs text-[var(--text-secondary)]">Day Streak</p>
        </div>
        <div className="glass-card p-4 flex flex-col items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-400 to-purple-500 text-white">
            <Target className="h-5 w-5" />
          </div>
          <p className="text-2xl font-bold text-[var(--text-primary)]">{stats.completedLessons}/{stats.totalLessons}</p>
          <p className="text-xs text-[var(--text-secondary)]">Lessons Done</p>
        </div>
        <div className="glass-card p-4 flex flex-col items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-500 text-white">
            <Star className="h-5 w-5" />
          </div>
          <p className="text-2xl font-bold text-[var(--text-primary)]">{stats.points}</p>
          <p className="text-xs text-[var(--text-secondary)]">Total Points</p>
        </div>
        <div className="glass-card p-4 flex flex-col items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white">
            <TrendingUp className="h-5 w-5" />
          </div>
          <p className="text-2xl font-bold text-[var(--text-primary)]">{stats.level}</p>
          <p className="text-xs text-[var(--text-secondary)]">Current Level</p>
        </div>
      </div>

      {/* Achievements */}
      <div className="mb-8">
        <div className="section-header">
          <h2 className="section-title">Achievements</h2>
          <button className="section-action">View all</button>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 horizontal-scroll">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className={`achievement-badge min-w-[140px] ${!ach.unlocked ? 'opacity-50' : ''}`}
            >
              <div className={`achievement-icon bg-gradient-to-br ${ach.color}`}>
                {ach.unlocked ? (
                  <ach.icon className="h-6 w-6" />
                ) : (
                  <Lock className="h-6 w-6" />
                )}
              </div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">{ach.title}</p>
              <p className="text-xs text-[var(--text-secondary)]">{ach.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Lessons */}
      <div>
        <div className="section-header">
          <h2 className="section-title">Your Lessons</h2>
        </div>
        <div className="flex flex-col gap-4">
          {lessons.map((lesson) => (
            <button
              key={lesson.id}
              onClick={() => !lesson.locked && setActiveLesson(lesson.id)}
              disabled={lesson.locked}
              className={`learning-card text-left ${lesson.locked ? 'opacity-60' : ''}`}
            >
              <div className="flex items-center gap-4">
                <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${lesson.color} text-white shadow-lg`}>
                  {lesson.locked ? (
                    <Lock className="h-6 w-6" />
                  ) : (
                    <lesson.icon className="h-6 w-6" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-[var(--text-primary)]">{lesson.title}</p>
                    {lesson.progress === 100 && (
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                    )}
                  </div>
                  <p className="text-sm text-[var(--text-secondary)]">{lesson.desc}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 progress-bar h-2">
                      <div
                        className="progress-fill h-2"
                        style={{ width: `${lesson.progress}%` }}
                      />
                    </div>
                    <span className="text-xs text-[var(--text-tertiary)]">
                      {lesson.completed}/{lesson.total}
                    </span>
                  </div>
                </div>
                {!lesson.locked && (
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-soft">
                    <Play className="h-4 w-4" />
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SignTrainer;
