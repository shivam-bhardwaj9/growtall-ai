import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Keyboard,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type Tab = 'workouts' | 'diet' | 'sleep' | 'tips' | 'coach';
type Exercise = { id: string; name: string; duration: number; category: string; description: string; icon: string };
type Meal = { id: string; meal: string; nutrients: string; done: boolean };
type Tip = { cat: string; title: string; body: string };
type ChatMessage = { role: 'ai' | 'user'; text: string };
type AppState = {
  progressDate: string;
  profile: {
    ageGroup: 'teen' | 'adult';
    gender: 'male' | 'female';
    heightCm: number;
    sleepTarget: number;
    reminderOn: boolean;
    reminderTime: string;
    dietType: 'veg' | 'nonveg';
  };
  activePlan: 'morning' | 'full' | 'custom';
  currentExIndex: number;
  plans: Record<'morning' | 'full' | 'custom', string[]>;
  completedToday: string[];
  dietVeg: Meal[];
  dietNonVeg: Meal[];
  sleepLog: { day: string; dateKey: string; hrs: number }[];
  tips: Tip[];
  aiMessages: ChatMessage[];
};

const STORAGE_KEY = 'growtall_ai_state_v3';
const C = {
  background: '#F2FBF5',
  white: '#FFFFFF',
  ink: '#0F291E',
  muted: '#4B6B5A',
  green: '#16A34A',
  greenDark: '#15803D',
  pale: '#DCFCE7',
  border: '#D1FAE5',
  soft: '#F0FDF4',
};

const EXERCISES: Record<string, Exercise> = {
  cobra: { id: 'cobra', name: 'Cobra Stretch', duration: 30, category: 'Yoga', icon: '🧘', description: 'Lie face down, press your palms beneath your shoulders, and gently lift your chest within a comfortable range.' },
  barhang: { id: 'barhang', name: 'Bar Hanging', duration: 25, category: 'Mobility', icon: '🪜', description: 'Only if you have a secure bar and it feels safe: hold briefly, keep your shoulders comfortable, and stop if you feel pain.' },
  forwardspine: { id: 'forwardspine', name: 'Forward Spine Stretch', duration: 30, category: 'Stretch', icon: '🙆', description: 'Sit with your legs extended and reach gently toward your toes without forcing the movement.' },
  catcow: { id: 'catcow', name: 'Cat-Cow Mobility', duration: 35, category: 'Yoga', icon: '🐈', description: 'On hands and knees, slowly alternate between a gentle arch and a rounded back.' },
  wallhold: { id: 'wallhold', name: 'Wall Posture Hold', duration: 40, category: 'Posture', icon: '🧍', description: 'Stand comfortably with your back near a wall and breathe steadily without forcing your posture.' },
  jumpingjacks: { id: 'jumpingjacks', name: 'Jumping Jacks', duration: 40, category: 'Aerobic', icon: '🤸', description: 'Do light jumping jacks at a pace that feels comfortable, or step side to side as a low-impact option.' },
  jumpsquats: { id: 'jumpsquats', name: 'Squat to Reach', duration: 30, category: 'Strength', icon: '🏃', description: 'Do a comfortable bodyweight squat and stand tall; skip the jump if it does not feel right.' },
  dryswim: { id: 'dryswim', name: 'Dry Land Swimming', duration: 30, category: 'Strength', icon: '🏊', description: 'Lie face down and slowly raise one arm and the opposite leg, then switch sides.' },
  toetouch: { id: 'toetouch', name: 'Standing Toe Touch', duration: 30, category: 'Stretch', icon: '🙌', description: 'Hinge gently at your hips and reach only as far as feels comfortable.' },
  treepose: { id: 'treepose', name: 'Tree Pose', duration: 35, category: 'Yoga', icon: '🌳', description: 'Balance on one leg with the other foot resting at your ankle or calf; use a wall for support.' },
};

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'workouts', label: 'Workout', icon: '🏃' },
  { id: 'diet', label: 'Meals', icon: '🥗' },
  { id: 'sleep', label: 'Sleep', icon: '🌙' },
  { id: 'tips', label: 'Tips', icon: '💡' },
  { id: 'coach', label: 'Coach', icon: '💬' },
];

const DEFAULT_TIPS: Tip[] = [
  { cat: 'posture', title: 'Take posture breaks', body: 'Raise screens closer to eye level and take short movement breaks during long periods of sitting.' },
  { cat: 'exercise', title: 'Move in a way you enjoy', body: 'Regular activity supports general health. Choose an activity that feels comfortable and sustainable.' },
  { cat: 'food', title: 'Build balanced meals', body: 'Include a mix of protein foods, vegetables or fruit, whole grains, and calcium-rich foods where appropriate.' },
  { cat: 'dressing', title: 'Choose a comfortable fit', body: 'Clothes that fit well can help you feel comfortable and confident.' },
  { cat: 'posture', title: 'Set up your desk', body: 'Keep your feet supported and your screen at a comfortable height. Change positions when you can.' },
  { cat: 'food', title: 'Keep a steady routine', body: 'Regular meals and a consistent sleep schedule can support your general wellbeing.' },
];

const DEFAULT_VEG: Meal[] = [
  { id: 'v1', meal: 'Morning: Warm milk or ragi malt with almonds', nutrients: 'Calcium and energy', done: false },
  { id: 'v2', meal: 'Breakfast: Paneer bhurji with multigrain toast', nutrients: 'Protein and calcium', done: false },
  { id: 'v3', meal: 'Lunch: Dal, rice, curd and spinach sabzi', nutrients: 'Protein, iron and calcium', done: false },
  { id: 'v4', meal: 'Snack: Roasted chana or yogurt with chia seeds', nutrients: 'Protein and minerals', done: false },
  { id: 'v5', meal: 'Dinner: Tofu or soya stir-fry with vegetables', nutrients: 'Plant protein and vegetables', done: false },
];
const DEFAULT_NONVEG: Meal[] = [
  { id: 'nv1', meal: 'Morning: Warm milk and boiled eggs', nutrients: 'Protein and calcium', done: false },
  { id: 'nv2', meal: 'Breakfast: Egg omelette with oats', nutrients: 'Protein and fiber', done: false },
  { id: 'nv3', meal: 'Lunch: Chicken, rice and curd', nutrients: 'Protein and calcium', done: false },
  { id: 'nv4', meal: 'Snack: Greek yogurt and pumpkin seeds', nutrients: 'Protein and minerals', done: false },
  { id: 'nv5', meal: 'Dinner: Fish with vegetables and grains', nutrients: 'Protein and omega-3 fats', done: false },
];

const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function createDefaultState(): AppState {
  return {
    progressDate: todayKey(),
    profile: { ageGroup: 'teen', gender: 'male', heightCm: 170, sleepTarget: 8.5, reminderOn: true, reminderTime: '07:30', dietType: 'veg' },
    activePlan: 'morning',
    currentExIndex: 0,
    plans: {
      morning: ['cobra', 'barhang', 'forwardspine', 'catcow', 'wallhold'],
      full: ['jumpingjacks', 'jumpsquats', 'barhang', 'cobra', 'dryswim', 'toetouch', 'treepose'],
      custom: ['cobra', 'barhang', 'treepose', 'wallhold'],
    },
    completedToday: [],
    dietVeg: DEFAULT_VEG.map((meal) => ({ ...meal })),
    dietNonVeg: DEFAULT_NONVEG.map((meal) => ({ ...meal })),
    sleepLog: [],
    tips: DEFAULT_TIPS,
    aiMessages: [{ role: 'ai', text: 'Hi! I’m your offline wellness coach. Ask me about balanced meals, sleep, or gentle mobility. I’m not a connected AI service or a medical professional.' }],
  };
}

function restoreState(raw: string): AppState {
  const defaults = createDefaultState();
  const saved = JSON.parse(raw) as Partial<AppState>;
  const state: AppState = {
    ...defaults,
    ...saved,
    profile: { ...defaults.profile, ...saved.profile },
    plans: { ...defaults.plans, ...saved.plans },
    dietVeg: Array.isArray(saved.dietVeg) ? saved.dietVeg : defaults.dietVeg,
    dietNonVeg: Array.isArray(saved.dietNonVeg) ? saved.dietNonVeg : defaults.dietNonVeg,
    completedToday: Array.isArray(saved.completedToday) ? saved.completedToday : [],
    sleepLog: Array.isArray(saved.sleepLog) ? saved.sleepLog : [],
    tips: Array.isArray(saved.tips) ? saved.tips : defaults.tips,
    aiMessages: Array.isArray(saved.aiMessages) ? saved.aiMessages : defaults.aiMessages,
  };
  if (!saved.progressDate) state.sleepLog = [];
  if (state.progressDate !== todayKey()) {
    state.progressDate = todayKey();
    state.completedToday = [];
    state.dietVeg = state.dietVeg.map((meal) => ({ ...meal, done: false }));
    state.dietNonVeg = state.dietNonVeg.map((meal) => ({ ...meal, done: false }));
  }
  return state;
}

function coachReply(question: string, diet: AppState['profile']['dietType']): string {
  const q = question.toLowerCase();
  if (['age', 'grow', 'taller', 'height'].some((word) => q.includes(word))) {
    return 'Height is influenced by factors including genetics and growth-plate development. Exercise and stretching do not lengthen bones or guarantee extra height. If you have concerns about growth, speak with a qualified healthcare professional.';
  }
  if (['veg', 'meal', 'food', 'eat', 'diet'].some((word) => q.includes(word))) {
    return diet === 'veg'
      ? 'Balanced vegetarian options can include dal, beans, tofu or paneer for protein, calcium-rich foods, vegetables, fruit and whole grains. Choose portions that suit your age and needs.'
      : 'Balanced meals can include eggs, fish or meat alongside beans or dal, vegetables, fruit, whole grains and calcium-rich foods. Choose portions that suit your age and needs.';
  }
  if (q.includes('sleep')) return 'A consistent sleep and wake schedule and a quiet, comfortable room may help support good sleep habits. Sleep needs vary with age; this app’s target is a preference, not a medical assessment.';
  if (['posture', 'desk', 'stretch', 'cobra', 'hang'].some((word) => q.includes(word))) {
    return 'For gentle mobility, try comfortable chest opening, cat-cow movements or a supported wall posture hold. Stop if you feel pain, dizziness or unusual symptoms. Skip hanging if it feels unsafe.';
  }
  return 'I’m an offline, rule-based guide—not a connected AI service or a medical professional. I can share general information about meals, sleep and gentle mobility. For personal health concerns, contact a qualified healthcare professional.';
}

function Card({ children, style }: { children: React.ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

function Label({ children, style }: { children: React.ReactNode; style?: object }) {
  return <Text style={[styles.label, style]}>{children}</Text>;
}

function ActionButton({
  title, onPress, variant = 'primary', compact = false, disabled = false,
}: {
  title: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'quiet'; compact?: boolean; disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        variant === 'primary' ? styles.buttonPrimary : variant === 'secondary' ? styles.buttonSecondary : styles.buttonQuiet,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text style={[styles.buttonText, variant === 'primary' && styles.buttonTextPrimary]}>{title}</Text>
    </Pressable>
  );
}

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.sectionTitle}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export default function App() {
  const [app, setApp] = useState<AppState>(() => createDefaultState());
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('workouts');
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerPhase, setTimerPhase] = useState<'exercise' | 'rest'>('exercise');
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [customVisible, setCustomVisible] = useState(false);
  const [customSelection, setCustomSelection] = useState<string[]>([]);
  const [reminderVisible, setReminderVisible] = useState(false);
  const [reminderOn, setReminderOn] = useState(true);
  const [reminderTime, setReminderTime] = useState('07:30');
  const [proVisible, setProVisible] = useState(false);
  const [sleepInput, setSleepInput] = useState('8');
  const [mealInput, setMealInput] = useState('');
  const [coachInput, setCoachInput] = useState('');
  const [tipFilter, setTipFilter] = useState('all');

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (active && raw) setApp(restoreState(raw));
      })
      .catch((error: unknown) => {
        Alert.alert('Could not load saved data', String(error));
      })
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(app)).catch((error: unknown) => {
      Alert.alert('Could not save your changes', String(error));
    });
  }, [app, hydrated]);

  const exerciseIds = app.plans[app.activePlan];
  const currentExercise = EXERCISES[exerciseIds[app.currentExIndex]] ?? EXERCISES.cobra;

  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setSecondsLeft((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, secondsLeft]);

  useEffect(() => {
    if (!timerRunning || secondsLeft !== 0) return;
    if (timerPhase === 'rest') {
      setTimerPhase('exercise');
      setSecondsLeft((EXERCISES[exerciseIds[app.currentExIndex]] ?? EXERCISES.cobra).duration);
      return;
    }
    const completedId = exerciseIds[app.currentExIndex];
    setApp((previous) => ({
      ...previous,
      completedToday: previous.completedToday.includes(completedId)
        ? previous.completedToday
        : [...previous.completedToday, completedId],
    }));
    if (app.currentExIndex < exerciseIds.length - 1) {
      setApp((previous) => ({ ...previous, currentExIndex: previous.currentExIndex + 1 }));
      setTimerPhase('rest');
      setSecondsLeft(10);
    } else {
      setTimerRunning(false);
      setSecondsLeft(currentExercise.duration);
      Alert.alert('Workout complete', 'Great job showing up for your routine.');
    }
  }, [app.currentExIndex, currentExercise.duration, exerciseIds, secondsLeft, timerPhase, timerRunning]);

  const mealList = app.profile.dietType === 'veg' ? app.dietVeg : app.dietNonVeg;
  const doneMeals = mealList.filter((meal) => meal.done).length;
  const avgSleep = useMemo(() => (
    app.sleepLog.length
      ? app.sleepLog.reduce((sum, entry) => sum + entry.hrs, 0) / app.sleepLog.length
      : null
  ), [app.sleepLog]);

  const updateProfile = (patch: Partial<AppState['profile']>) => {
    setApp((previous) => ({ ...previous, profile: { ...previous.profile, ...patch } }));
  };

  const changePlan = (plan: AppState['activePlan']) => {
    setTimerRunning(false);
    setTimerPhase('exercise');
    setApp((previous) => ({ ...previous, activePlan: plan, currentExIndex: 0 }));
    setSecondsLeft(EXERCISES[app.plans[plan][0]]?.duration ?? 30);
  };

  const selectExercise = (index: number) => {
    setTimerRunning(false);
    setTimerPhase('exercise');
    setApp((previous) => ({ ...previous, currentExIndex: index }));
    setSecondsLeft(EXERCISES[exerciseIds[index]]?.duration ?? 30);
  };

  const toggleCompleted = (id: string) => {
    setApp((previous) => ({
      ...previous,
      completedToday: previous.completedToday.includes(id)
        ? previous.completedToday.filter((completed) => completed !== id)
        : [...previous.completedToday, id],
    }));
  };

  const sendCoachMessage = (message: string) => {
    const text = message.trim();
    if (!text) return;
    Keyboard.dismiss();
    setApp((previous) => ({
      ...previous,
      aiMessages: [
        ...previous.aiMessages,
        { role: 'user', text },
        { role: 'ai', text: coachReply(text, previous.profile.dietType) },
      ],
    }));
    setCoachInput('');
  };

  const openCustomBuilder = () => {
    setCustomSelection(app.plans.custom);
    setCustomVisible(true);
  };

  const saveCustomPlan = () => {
    if (!customSelection.length) {
      Alert.alert('Choose an exercise', 'Select at least one move for your custom plan.');
      return;
    }
    setTimerRunning(false);
    setTimerPhase('exercise');
    setApp((previous) => ({
      ...previous,
      plans: { ...previous.plans, custom: customSelection },
      activePlan: 'custom',
      currentExIndex: 0,
    }));
    setSecondsLeft(EXERCISES[customSelection[0]].duration);
    setCustomVisible(false);
  };

  const addMeal = () => {
    const value = mealInput.trim();
    if (!value) return;
    const meal: Meal = { id: `custom-${Date.now()}`, meal: value, nutrients: 'Custom meal', done: true };
    setApp((previous) => previous.profile.dietType === 'veg'
      ? { ...previous, dietVeg: [...previous.dietVeg, meal] }
      : { ...previous, dietNonVeg: [...previous.dietNonVeg, meal] });
    setMealInput('');
    Keyboard.dismiss();
  };

  const logSleep = () => {
    const hours = Number(sleepInput);
    if (!Number.isFinite(hours) || hours < 3 || hours > 12) {
      Alert.alert('Check your entry', 'Enter a sleep duration between 3 and 12 hours.');
      return;
    }
    const now = new Date();
    const dateKey = todayKey();
    const day = now.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    setApp((previous) => {
      const existing = previous.sleepLog.findIndex((entry) => entry.dateKey === dateKey);
      const updated = [...previous.sleepLog];
      if (existing >= 0) updated[existing] = { day, dateKey, hrs: hours };
      else updated.push({ day, dateKey, hrs: hours });
      return { ...previous, sleepLog: updated.slice(-7) };
    });
    Keyboard.dismiss();
  };

  const renderWorkout = () => {
    const title = app.activePlan === 'morning'
      ? 'Morning Spine Stretch'
      : app.activePlan === 'full' ? 'Full Mobility & Posture' : 'My Custom Plan';
    const finished = exerciseIds.filter((id) => app.completedToday.includes(id)).length;
    return (
      <>
        <Card style={styles.healthCard}>
          <Label>Wellness routine</Label>
          <Text style={styles.heroTitle}>Move well, feel your best</Text>
          <Text style={styles.bodyText}>Gentle exercise supports mobility, strength and posture. It cannot guarantee extra height or increase bone length.</Text>
        </Card>
        <Card>
          <SectionTitle title="Your profile" subtitle="You can update these preferences at any time." />
          <View style={styles.row}>
            <Label>Age group</Label>
            <View style={styles.inline}>
              <ActionButton title="Under 18" compact variant={app.profile.ageGroup === 'teen' ? 'primary' : 'secondary'} onPress={() => updateProfile({ ageGroup: 'teen' })} />
              <ActionButton title="18+ Adult" compact variant={app.profile.ageGroup === 'adult' ? 'primary' : 'secondary'} onPress={() => updateProfile({ ageGroup: 'adult' })} />
            </View>
          </View>
          <View style={styles.row}>
            <Label>Profile</Label>
            <View style={styles.inline}>
              <ActionButton title="Male" compact variant={app.profile.gender === 'male' ? 'primary' : 'secondary'} onPress={() => updateProfile({ gender: 'male' })} />
              <ActionButton title="Female" compact variant={app.profile.gender === 'female' ? 'primary' : 'secondary'} onPress={() => updateProfile({ gender: 'female' })} />
            </View>
          </View>
          <View style={styles.row}>
            <Label>Height (cm)</Label>
            <View style={styles.inline}>
              <ActionButton title="−" compact variant="secondary" onPress={() => updateProfile({ heightCm: Math.max(120, app.profile.heightCm - 1) })} />
              <Text style={styles.metricNumber}>{app.profile.heightCm}</Text>
              <ActionButton title="+" compact variant="secondary" onPress={() => updateProfile({ heightCm: Math.min(220, app.profile.heightCm + 1) })} />
            </View>
          </View>
          <Text style={styles.caption}>Profile values are stored on this device only.</Text>
        </Card>
        <SectionTitle title="Choose your routine" subtitle="Move within a comfortable range and stop if anything hurts." />
        <View style={styles.planRow}>
          {([
            ['morning', '☀️', 'Morning', '5 moves'],
            ['full', '⚡', 'Full routine', '7 moves'],
            ['custom', '✏️', 'Custom', `${app.plans.custom.length} moves`],
          ] as const).map(([id, icon, name, detail]) => (
            <Pressable key={id} onPress={() => id === 'custom' ? openCustomBuilder() : changePlan(id)} style={[styles.planCard, app.activePlan === id && styles.selectedPlan]}>
              <Text style={styles.planIcon}>{icon}</Text>
              <Text style={styles.planTitle}>{name}</Text>
              <Text style={styles.caption}>{detail}</Text>
            </Pressable>
          ))}
        </View>
        <Card>
          <View style={styles.row}>
            <View>
              <Text style={styles.cardTitle}>{title}</Text>
              <Text style={styles.caption}>Completed {finished} of {exerciseIds.length}</Text>
            </View>
            <ActionButton title="Customize" compact variant="secondary" onPress={openCustomBuilder} />
          </View>
          <View style={styles.stack}>
            {exerciseIds.map((id, index) => {
              const exercise = EXERCISES[id];
              const done = app.completedToday.includes(id);
              return (
                <View key={id} style={[styles.exerciseRow, app.currentExIndex === index && styles.exerciseActive]}>
                  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: done }} onPress={() => toggleCompleted(id)} style={[styles.check, done && styles.checkDone]}>
                    <Text style={styles.checkText}>{done ? '✓' : ''}</Text>
                  </Pressable>
                  <Pressable style={styles.exerciseSelect} onPress={() => selectExercise(index)}>
                    <Text style={styles.exerciseName}>{exercise.name}</Text>
                    <Text style={styles.caption}>{exercise.category} · {exercise.duration}s</Text>
                  </Pressable>
                  {app.currentExIndex === index ? <Text style={styles.activeTag}>ACTIVE</Text> : null}
                </View>
              );
            })}
          </View>
        </Card>
        <Card>
          <View style={styles.playerHeader}>
            <View style={styles.playerIcon}><Text style={styles.playerEmoji}>{currentExercise.icon}</Text></View>
            <Text style={styles.pill}>{timerPhase === 'rest' ? 'REST' : currentExercise.category.toUpperCase()}</Text>
          </View>
          <Text style={styles.playerTitle}>{timerPhase === 'rest' ? 'Rest & breathe' : currentExercise.name}</Text>
          <Text style={styles.bodyText}>{timerPhase === 'rest' ? `Next up: ${currentExercise.name}. Relax and take a breath.` : currentExercise.description}</Text>
          <Text style={styles.timer}>{`00:${String(secondsLeft).padStart(2, '0')}`}</Text>
          <View style={[styles.inline, styles.centered]}>
            <ActionButton title="‹ Previous" compact variant="secondary" onPress={() => selectExercise((app.currentExIndex - 1 + exerciseIds.length) % exerciseIds.length)} />
            <ActionButton title={timerRunning ? 'Pause' : secondsLeft === currentExercise.duration ? 'Start' : 'Resume'} onPress={() => setTimerRunning((running) => !running)} />
            <ActionButton title="Next ›" compact variant="secondary" onPress={() => selectExercise((app.currentExIndex + 1) % exerciseIds.length)} />
          </View>
        </Card>
        <Card>
          <Text style={styles.cardTitle}>Daily preferences</Text>
          <Text style={styles.bodyText}>Reminder: {app.profile.reminderOn ? app.profile.reminderTime : 'Off'} · This saves a preference only; no notification is scheduled.</Text>
          <View style={styles.inline}>
            <ActionButton title="Reminder settings" variant="secondary" onPress={() => {
              setReminderOn(app.profile.reminderOn);
              setReminderTime(app.profile.reminderTime);
              setReminderVisible(true);
            }} />
            <ActionButton title="Pro preview" variant="quiet" onPress={() => setProVisible(true)} />
          </View>
        </Card>
        <Text style={styles.disclaimer}>If you have pain, an injury, or concerns about growth, speak with a qualified healthcare professional.</Text>
      </>
    );
  };

  const renderDiet = () => (
    <>
      <SectionTitle title="Meals" subtitle="A simple checklist for your daily meal routine." />
      <Card>
        <View style={styles.inline}>
          <ActionButton title="Vegetarian" variant={app.profile.dietType === 'veg' ? 'primary' : 'secondary'} onPress={() => updateProfile({ dietType: 'veg' })} />
          <ActionButton title="Non-vegetarian" variant={app.profile.dietType === 'nonveg' ? 'primary' : 'secondary'} onPress={() => updateProfile({ dietType: 'nonveg' })} />
        </View>
        <View style={styles.row}>
          <Text style={styles.cardTitle}>{app.profile.dietType === 'veg' ? 'Vegetarian meal ideas' : 'Non-vegetarian meal ideas'}</Text>
          <Text style={styles.activeTag}>{doneMeals}/{mealList.length} DONE</Text>
        </View>
        <Text style={styles.caption}>Meal ideas are general examples, not a personalized nutrition plan.</Text>
        <View style={styles.stack}>
          {mealList.map((meal) => (
            <Pressable key={meal.id} onPress={() => setApp((previous) => {
              const key = previous.profile.dietType === 'veg' ? 'dietVeg' : 'dietNonVeg';
              return { ...previous, [key]: previous[key].map((item) => item.id === meal.id ? { ...item, done: !item.done } : item) };
            })} style={[styles.mealRow, meal.done && styles.mealDone]}>
              <View style={[styles.check, meal.done && styles.checkDone]}><Text style={styles.checkText}>{meal.done ? '✓' : ''}</Text></View>
              <View style={styles.flex}>
                <Text style={[styles.exerciseName, meal.done && styles.crossed]}>{meal.meal}</Text>
                <Text style={styles.caption}>{meal.nutrients}</Text>
              </View>
            </Pressable>
          ))}
        </View>
        <View style={styles.inputRow}>
          <TextInput value={mealInput} onChangeText={setMealInput} onSubmitEditing={addMeal} returnKeyType="done" placeholder="Add a meal idea" placeholderTextColor={C.muted} style={[styles.input, styles.flex]} />
          <ActionButton title="Add" onPress={addMeal} />
        </View>
      </Card>
    </>
  );

  const renderSleep = () => {
    const maxHours = 12;
    const chartData = app.sleepLog.slice(-7);
    return (
      <>
        <SectionTitle title="Sleep" subtitle="Track your sleep and set a personal target." />
        <Card>
          <View style={styles.row}>
            <Text style={styles.cardTitle}>Last 7 logged days</Text>
            <Text style={styles.activeTag}>{avgSleep === null ? 'NO LOGS' : `AVG ${avgSleep.toFixed(1)} HRS`}</Text>
          </View>
          {chartData.length ? (
            <View style={styles.chart}>
              {chartData.map((entry) => (
                <View key={entry.dateKey} style={styles.barColumn}>
                  <Text style={styles.barValue}>{entry.hrs}h</Text>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { height: `${Math.min(100, (entry.hrs / maxHours) * 100)}%`, backgroundColor: entry.hrs >= app.profile.sleepTarget ? C.green : '#86EFAC' }]} />
                  </View>
                  <Text style={styles.barLabel}>{entry.day}</Text>
                </View>
              ))}
            </View>
          ) : <Text style={styles.emptyState}>No sleep entries yet. Log last night to start your chart.</Text>}
          <View style={styles.row}>
            <View style={styles.flex}>
              <Text style={styles.label}>Sleep target</Text>
              <Text style={styles.caption}>{app.profile.sleepTarget.toFixed(1)} hours</Text>
            </View>
            <View style={styles.inline}>
              <ActionButton title="−" compact variant="secondary" onPress={() => updateProfile({ sleepTarget: Math.max(7, app.profile.sleepTarget - 0.5) })} />
              <ActionButton title="+" compact variant="secondary" onPress={() => updateProfile({ sleepTarget: Math.min(10, app.profile.sleepTarget + 0.5) })} />
            </View>
          </View>
          <View style={styles.separator} />
          <Label>Hours slept last night</Label>
          <View style={styles.inputRow}>
            <TextInput value={sleepInput} onChangeText={setSleepInput} keyboardType="decimal-pad" returnKeyType="done" placeholder="Hours (3–12)" style={[styles.input, styles.flex]} />
            <ActionButton title="Log sleep" onPress={logSleep} />
          </View>
        </Card>
        <Text style={styles.disclaimer}>Sleep needs vary by age and individual. This tracker is not a medical assessment.</Text>
      </>
    );
  };

  const renderTips = () => {
    const filters = ['all', 'posture', 'exercise', 'food', 'dressing'];
    const tips = tipFilter === 'all' ? app.tips : app.tips.filter((tip) => tip.cat === tipFilter);
    return (
      <>
        <SectionTitle title="Everyday wellness tips" subtitle="General ideas for movement, meals, sleep and comfort." />
        <View style={styles.inline}>
          {filters.map((filter) => (
            <ActionButton key={filter} title={filter[0].toUpperCase() + filter.slice(1)} compact variant={tipFilter === filter ? 'primary' : 'secondary'} onPress={() => setTipFilter(filter)} />
          ))}
        </View>
        {tips.map((tip) => (
          <Card key={tip.title}>
            <Text style={styles.pill}>{tip.cat.toUpperCase()}</Text>
            <Text style={styles.cardTitle}>{tip.title}</Text>
            <Text style={styles.bodyText}>{tip.body}</Text>
          </Card>
        ))}
      </>
    );
  };

  const renderCoach = () => {
    const quickPrompts = [
      'Can exercise make me taller?',
      'Suggest balanced vegetarian meals',
      'How can I improve my sleep routine?',
      'What are gentle desk stretches?',
    ];
    return (
      <>
        <SectionTitle title="Offline wellness coach" subtitle="Rule-based general guidance. Not medical advice." />
        <Card>
          <Text style={styles.cardTitle}>Your profile context</Text>
          <Text style={styles.caption}>
            {app.profile.ageGroup === 'teen' ? 'Under 18' : 'Adult'} · {app.profile.gender} · {app.profile.heightCm} cm · {app.profile.dietType === 'veg' ? 'Vegetarian' : 'Non-vegetarian'}
          </Text>
        </Card>
        <Card style={styles.chatCard}>
          <ScrollView style={styles.chatList} contentContainerStyle={styles.stack}>
            {app.aiMessages.map((message, index) => (
              <View key={`${index}-${message.role}`} style={[styles.message, message.role === 'user' ? styles.userMessage : styles.aiMessage]}>
                <Text style={message.role === 'user' ? styles.userMessageText : styles.messageText}>{message.text}</Text>
              </View>
            ))}
          </ScrollView>
          <View style={styles.quickPrompts}>
            {quickPrompts.map((prompt) => (
              <Pressable key={prompt} onPress={() => sendCoachMessage(prompt)} style={styles.quickPrompt}>
                <Text style={styles.quickPromptText}>{prompt}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.inputRow}>
            <TextInput value={coachInput} onChangeText={setCoachInput} onSubmitEditing={() => sendCoachMessage(coachInput)} returnKeyType="send" placeholder="Ask about meals, sleep or mobility" style={[styles.input, styles.flex]} />
            <ActionButton title="Send" onPress={() => sendCoachMessage(coachInput)} />
          </View>
        </Card>
        <Text style={styles.disclaimer}>The coach works offline and does not connect to an AI service or replace professional advice.</Text>
      </>
    );
  };

  if (!hydrated) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />
        <View style={styles.loading}>
          <Text style={styles.brand}>GrowTall <Text style={styles.brandGreen}>AI</Text></Text>
          <Text style={styles.caption}>Loading your saved preferences…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.appHeader}>
        <View style={styles.logo}><Text style={styles.logoText}>↗</Text></View>
        <View style={styles.flex}>
          <Text style={styles.brand}>GrowTall <Text style={styles.brandGreen}>AI</Text></Text>
          <Text style={styles.caption}>Height & wellness coach</Text>
        </View>
        <Pressable onPress={() => {
          setReminderOn(app.profile.reminderOn);
          setReminderTime(app.profile.reminderTime);
          setReminderVisible(true);
        }} style={styles.headerPill}><Text style={styles.headerPillText}>🔔 {app.profile.reminderOn ? app.profile.reminderTime : 'Off'}</Text></Pressable>
        <Pressable onPress={() => setProVisible(true)} style={styles.upgradeButton}><Text style={styles.upgradeText}>Pro</Text></Pressable>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {activeTab === 'workouts' ? renderWorkout()
          : activeTab === 'diet' ? renderDiet()
            : activeTab === 'sleep' ? renderSleep()
              : activeTab === 'tips' ? renderTips()
                : renderCoach()}
        <View style={styles.footer}><Text style={styles.caption}>Your information stays on this device.</Text></View>
      </ScrollView>
      <View style={styles.tabBar}>
        {TABS.map((tab) => (
          <Pressable key={tab.id} accessibilityRole="tab" accessibilityState={{ selected: activeTab === tab.id }} onPress={() => {
            Keyboard.dismiss();
            setActiveTab(tab.id);
          }} style={styles.tabButton}>
            <Text style={[styles.tabIcon, activeTab === tab.id && styles.tabSelected]}>{tab.icon}</Text>
            <Text style={[styles.tabLabel, activeTab === tab.id && styles.tabSelected]}>{tab.label}</Text>
          </Pressable>
        ))}
      </View>
      <Modal visible={customVisible} transparent animationType="slide" onRequestClose={() => setCustomVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <SectionTitle title="Customize your routine" subtitle="Choose the exercises you want to include." />
            <ScrollView style={styles.modalList}>
              {Object.values(EXERCISES).map((exercise) => {
                const checked = customSelection.includes(exercise.id);
                return (
                  <Pressable key={exercise.id} onPress={() => setCustomSelection((previous) => checked ? previous.filter((id) => id !== exercise.id) : [...previous, exercise.id])} style={styles.exerciseRow}>
                    <View style={[styles.check, checked && styles.checkDone]}><Text style={styles.checkText}>{checked ? '✓' : ''}</Text></View>
                    <View style={styles.flex}>
                      <Text style={styles.exerciseName}>{exercise.name}</Text>
                      <Text style={styles.caption}>{exercise.category} · {exercise.duration}s</Text>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={styles.inline}>
              <ActionButton title="Cancel" variant="secondary" onPress={() => setCustomVisible(false)} />
              <ActionButton title="Save routine" onPress={saveCustomPlan} />
            </View>
          </View>
        </View>
      </Modal>
      <Modal visible={reminderVisible} transparent animationType="fade" onRequestClose={() => setReminderVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <SectionTitle title="Reminder preference" subtitle="This app currently does not schedule notifications." />
            <Pressable onPress={() => setReminderOn((enabled) => !enabled)} style={styles.row}>
              <Text style={styles.label}>Reminder enabled</Text>
              <View style={[styles.check, reminderOn && styles.checkDone]}><Text style={styles.checkText}>{reminderOn ? '✓' : ''}</Text></View>
            </Pressable>
            <Text style={styles.label}>Preferred time (HH:MM)</Text>
            <TextInput value={reminderTime} onChangeText={setReminderTime} maxLength={5} placeholder="07:30" style={styles.input} />
            <View style={styles.inline}>
              <ActionButton title="Cancel" variant="secondary" onPress={() => setReminderVisible(false)} />
              <ActionButton title="Save preference" onPress={() => {
                if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(reminderTime)) {
                  Alert.alert('Invalid time', 'Use 24-hour time, for example 07:30.');
                  return;
                }
                updateProfile({ reminderOn, reminderTime });
                setReminderVisible(false);
                Alert.alert('Preference saved', 'No notification will be scheduled in this version.');
              }} />
            </View>
          </View>
        </View>
      </Modal>
      <Modal visible={proVisible} transparent animationType="fade" onRequestClose={() => setProVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <SectionTitle title="Pro preview" subtitle="This is a visual preview only." />
            <Text style={styles.bodyText}>No payment, subscription, or paid entitlement is available in this app.</Text>
            <ActionButton title="Close" onPress={() => setProVisible(false)} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: C.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  appHeader: { minHeight: 62, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.border },
  logo: { width: 38, height: 38, borderRadius: 12, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' },
  logoText: { color: C.white, fontSize: 24, fontWeight: '800' },
  brand: { fontWeight: '800', color: C.ink, fontSize: 16 },
  brandGreen: { color: C.greenDark },
  headerPill: { borderWidth: 1, borderColor: C.border, backgroundColor: C.soft, borderRadius: 18, paddingHorizontal: 9, paddingVertical: 7 },
  headerPillText: { color: C.greenDark, fontSize: 11, fontWeight: '700' },
  upgradeButton: { backgroundColor: C.green, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8 },
  upgradeText: { color: C.white, fontWeight: '800', fontSize: 12 },
  content: { padding: 14, paddingBottom: 26, gap: 12 },
  card: { backgroundColor: C.white, borderColor: C.border, borderWidth: 1, borderRadius: 18, padding: 16, gap: 12 },
  healthCard: { backgroundColor: '#F0FDF4' },
  sectionTitle: { gap: 4, paddingTop: 4 },
  title: { color: C.ink, fontWeight: '800', fontSize: 21 },
  heroTitle: { fontSize: 22, fontWeight: '800', color: C.ink },
  subtitle: { color: C.muted, fontSize: 13, lineHeight: 19 },
  label: { color: C.ink, fontWeight: '700', fontSize: 13 },
  bodyText: { color: C.muted, fontSize: 13, lineHeight: 20 },
  caption: { color: C.muted, fontSize: 11, lineHeight: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  inline: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  centered: { justifyContent: 'center' },
  button: { minHeight: 42, borderRadius: 12, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  buttonCompact: { minHeight: 34, paddingHorizontal: 10, borderRadius: 10 },
  buttonPrimary: { backgroundColor: C.green },
  buttonSecondary: { backgroundColor: C.soft, borderWidth: 1, borderColor: C.border },
  buttonQuiet: { backgroundColor: 'transparent' },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { color: C.greenDark, fontSize: 12, fontWeight: '700' },
  buttonTextPrimary: { color: C.white },
  pressed: { opacity: 0.75 },
  metricNumber: { minWidth: 36, textAlign: 'center', color: C.ink, fontWeight: '800', fontSize: 16 },
  planRow: { flexDirection: 'row', gap: 8 },
  planCard: { flex: 1, minHeight: 105, padding: 11, borderRadius: 15, backgroundColor: C.white, borderWidth: 1, borderColor: C.border, justifyContent: 'center', gap: 4 },
  selectedPlan: { backgroundColor: C.soft, borderColor: C.green, borderWidth: 2 },
  planIcon: { fontSize: 22 },
  planTitle: { color: C.ink, fontWeight: '800', fontSize: 12 },
  cardTitle: { color: C.ink, fontSize: 15, fontWeight: '800' },
  stack: { gap: 8 },
  exerciseRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 11, borderRadius: 13, borderWidth: 1, borderColor: C.border, backgroundColor: '#FAFFFB' },
  exerciseActive: { backgroundColor: C.soft, borderColor: '#86EFAC' },
  check: { width: 23, height: 23, borderRadius: 7, borderWidth: 1, borderColor: '#86EFAC', alignItems: 'center', justifyContent: 'center', backgroundColor: C.white },
  checkDone: { backgroundColor: C.green, borderColor: C.green },
  checkText: { color: C.white, fontSize: 14, fontWeight: '900' },
  exerciseSelect: { flex: 1, gap: 2 },
  exerciseName: { color: C.ink, fontSize: 13, fontWeight: '700' },
  activeTag: { color: C.greenDark, fontWeight: '800', fontSize: 10 },
  crossed: { textDecorationLine: 'line-through', color: C.muted },
  playerHeader: { alignItems: 'center', gap: 10 },
  playerIcon: { width: 132, height: 112, borderRadius: 22, backgroundColor: C.soft, borderColor: C.border, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  playerEmoji: { fontSize: 62 },
  pill: { color: C.greenDark, backgroundColor: C.pale, overflow: 'hidden', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, fontSize: 10, fontWeight: '800', alignSelf: 'flex-start' },
  playerTitle: { color: C.ink, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  timer: { color: C.ink, fontSize: 42, fontWeight: '800', fontVariant: ['tabular-nums'], textAlign: 'center', marginVertical: 4 },
  disclaimer: { color: C.muted, fontSize: 11, lineHeight: 17, paddingHorizontal: 2 },
  footer: { alignItems: 'center', paddingVertical: 8 },
  tabBar: { flexDirection: 'row', paddingHorizontal: 5, paddingTop: 8, paddingBottom: 6, backgroundColor: C.white, borderTopColor: C.border, borderTopWidth: 1 },
  tabButton: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 46 },
  tabIcon: { fontSize: 18, opacity: 0.7 },
  tabLabel: { color: C.muted, fontSize: 10, fontWeight: '600' },
  tabSelected: { color: C.greenDark, opacity: 1, fontWeight: '800' },
  mealRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 11, borderRadius: 13, borderWidth: 1, borderColor: C.border, backgroundColor: '#FAFFFB' },
  mealDone: { backgroundColor: C.soft },
  flex: { flex: 1 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { minHeight: 44, borderWidth: 1, borderColor: C.border, backgroundColor: C.white, borderRadius: 12, paddingHorizontal: 12, color: C.ink, fontSize: 13 },
  separator: { height: 1, backgroundColor: C.border },
  chart: { flexDirection: 'row', height: 176, gap: 8, paddingTop: 12, paddingBottom: 4 },
  barColumn: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 5 },
  barValue: { color: C.muted, fontSize: 10, fontWeight: '700' },
  barTrack: { width: '75%', flex: 1, justifyContent: 'flex-end', backgroundColor: '#F0FDF4', borderRadius: 7, overflow: 'hidden' },
  barFill: { width: '100%', borderRadius: 7 },
  barLabel: { color: C.muted, fontSize: 9 },
  emptyState: { textAlign: 'center', color: C.muted, paddingVertical: 24, fontSize: 13 },
  quickPrompts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  quickPrompt: { backgroundColor: C.soft, borderColor: C.border, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 16 },
  quickPromptText: { color: C.greenDark, fontSize: 11, fontWeight: '600' },
  chatCard: { minHeight: 460 },
  chatList: { maxHeight: 320 },
  message: { maxWidth: '90%', padding: 12, borderRadius: 15 },
  aiMessage: { alignSelf: 'flex-start', backgroundColor: C.soft, borderColor: C.border, borderWidth: 1 },
  userMessage: { alignSelf: 'flex-end', backgroundColor: C.green },
  messageText: { color: C.ink, fontSize: 12, lineHeight: 18 },
  userMessageText: { color: C.white, fontSize: 12, lineHeight: 18 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.42)', justifyContent: 'center', padding: 18 },
  modalCard: { backgroundColor: C.white, borderRadius: 20, padding: 18, gap: 14, maxHeight: '85%' },
  modalList: { maxHeight: 380 },
});
