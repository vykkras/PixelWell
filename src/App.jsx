import { useEffect, useMemo, useRef, useState } from 'react';

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const STORAGE_KEY = 'pixelwell_app_v1';
const DAILY_QUOTES = [
  'Small steps still move you forward.',
  'Consistency beats intensity over time.',
  'Your future self is built by today.',
  'Progress, not perfection, wins the long game.',
  'You are one focused hour away from momentum.',
  'Discipline is self-respect in motion.',
  'Done is better than delayed.',
  'Energy grows where attention goes.',
  'Protect your habits and your habits protect you.',
  'Today is a fresh chance to keep your promise.',
];
const ICONS = [
  '🏃', '🧘', '💪', '📚', '🥗', '💧', '😴', '🎨', '🎵', '🧹', '🌿', '💊', '🛁', '✍️', '🧠', '🚶', '🍎', '☕',
  '🧗', '🎯', '🚴', '🏊', '🥊', '🤸', '🏋️', '🤾', '🥾', '⚽', '🏀', '🏐', '🎾', '🏸', '🥎', '🏓', '🧩', '♟️',
  '🎮', '🕹️', '🎬', '📷', '🧵', '🪴', '🌱', '🌸', '🌻', '🍵', '🥑', '🥕', '🥦', '🍇', '🍓', '🍊', '🍌',
  '🥝', '🥜', '🫐', '🍉', '🫘', '🥛', '🫖', '🧃', '🛌', '🕯️', '🧴', '🪥', '🧼', '🚿', '🧺', '🧠', '🫀',
  '🫁', '🧍', '🧎', '🚭', '📵', '🕗', '⏱️', '📔', '🗓️', '✅', '🫶', '🤝', '👟', '🧦', '🧭', '🧘‍♂️', '🧘‍♀️',
  '🕺', '💃', '🏕️', '🌅', '🌙', '☀️', '🌈', '🧊', '🔥', '💤', '🛹', '🪁', '🎤', '🎻', '🎹', '🥁', '📖',
  '📘', '📝', '💡', '🧪', '🔬', '🧰', '🪵', '🛠️', '🎁', '⭐', '🌟', '🏆', '🥇', '🎉', '🫧', '🪞', '🧸',
];

const ICON_SUGGESTION_RULES = [
  { icon: '🏃', keywords: ['run', 'running', 'jog', 'cardio'] },
  { icon: '🚶', keywords: ['walk', 'walking', 'steps'] },
  { icon: '🚴', keywords: ['bike', 'cycling'] },
  { icon: '🏊', keywords: ['swim', 'swimming'] },
  { icon: '💪', keywords: ['gym', 'workout', 'lift', 'strength'] },
  { icon: '🧘', keywords: ['meditate', 'meditation', 'mindful', 'yoga', 'breath', 'breathing'] },
  { icon: '😴', keywords: ['sleep', 'bed', 'rest', 'nap'] },
  { icon: '💧', keywords: ['water', 'hydrate', 'hydration', 'drink'] },
  { icon: '🥗', keywords: ['salad', 'healthy', 'meal', 'eat', 'nutrition'] },
  { icon: '🍎', keywords: ['fruit', 'apple', 'snack'] },
  { icon: '☕', keywords: ['coffee', 'cafe', 'caffeine', 'tea'] },
  { icon: '📚', keywords: ['read', 'reading', 'book', 'study'] },
  { icon: '✍️', keywords: ['journal', 'write', 'writing', 'notes'] },
  { icon: '🎨', keywords: ['draw', 'painting', 'art', 'sketch'] },
  { icon: '🎵', keywords: ['music', 'song', 'listen', 'practice'] },
  { icon: '🧹', keywords: ['clean', 'tidy', 'organize', 'room'] },
  { icon: '💊', keywords: ['medicine', 'meds', 'pill', 'vitamin'] },
  { icon: '🛁', keywords: ['bath', 'shower', 'self care', 'spa'] },
  { icon: '🌿', keywords: ['nature', 'garden', 'outside', 'plants'] },
  { icon: '🎯', keywords: ['goal', 'focus', 'target', 'plan'] },
];

const COMMUNITY_USERS = [
  { name: 'Alex', avatar: '🛰️' },
  { name: 'Maya', avatar: '🌸' },
  { name: 'Jordan', avatar: '⚡' },
  { name: 'Sofi', avatar: '🌿' },
  { name: 'Ravi', avatar: '🔥' },
  { name: 'Nina', avatar: '🌙' },
];

function getSuggestedIcons(inputText) {
  const text = inputText.trim().toLowerCase();
  if (!text) return ICONS.slice(0, 10);

  const scored = new Map();
  ICON_SUGGESTION_RULES.forEach(({ icon, keywords }) => {
    let score = 0;
    keywords.forEach((keyword) => {
      if (text.includes(keyword)) score += keyword.length;
    });
    if (score > 0) scored.set(icon, (scored.get(icon) ?? 0) + score);
  });

  const ranked = [...scored.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([icon]) => icon)
    .filter((icon) => ICONS.includes(icon));

  const fallback = ICONS.filter((icon) => !ranked.includes(icon)).slice(0, 10);
  return [...ranked, ...fallback].slice(0, 10);
}

function createEmptyWeekChecks() {
  return {
    0: new Set(),
    1: new Set(),
    2: new Set(),
    3: new Set(),
    4: new Set(),
    5: new Set(),
    6: new Set(),
  };
}

function serializeChecked(checked) {
  const serialized = {};
  for (let i = 0; i < 7; i += 1) {
    serialized[i] = [...(checked[i] ?? new Set())];
  }
  return serialized;
}

function deserializeChecked(rawChecked) {
  const normalized = createEmptyWeekChecks();
  if (!rawChecked || typeof rawChecked !== 'object') return normalized;

  for (let i = 0; i < 7; i += 1) {
    const values = rawChecked[i] ?? rawChecked[String(i)];
    if (Array.isArray(values)) {
      normalized[i] = new Set(values.filter((value) => typeof value === 'number'));
    }
  }

  return normalized;
}

function loadStoredState() {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function formatTimeLabel(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function getDateKey(date = new Date()) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

function getQuoteForDate(dateKey) {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) % 1000000;
  }
  return DAILY_QUOTES[hash % DAILY_QUOTES.length];
}

const COLLECTIBLES = [
  {
    name: 'Star Cat',
    art: [
      [0, 'y', 0, 0, 0, 0, 'y', 0],
      ['y', 'y', 'y', 'y', 'y', 'y', 'y', 'y'],
      ['y', 'o', 'y', 'y', 'y', 'y', 'o', 'y'],
      ['y', 'y', 'y', 'w', 'w', 'y', 'y', 'y'],
      [0, 'y', 'y', 'y', 'y', 'y', 'y', 0],
      [0, 'y', 't', 'y', 'y', 't', 'y', 0],
      [0, 'y', 'y', 'y', 'y', 'y', 'y', 0],
      [0, 0, 'y', 'y', 'y', 'y', 0, 0],
    ],
    palette: { y: '#ffe45f', o: '#222', w: '#fff', t: '#ff8c00' },
  },
  {
    name: 'Moon Frog',
    art: [
      [0, 0, 'g', 'g', 'g', 'g', 0, 0],
      [0, 'g', 'g', 'g', 'g', 'g', 'g', 0],
      ['g', 'g', 'e', 'g', 'g', 'e', 'g', 'g'],
      ['g', 'g', 'g', 'g', 'g', 'g', 'g', 'g'],
      ['g', 'g', 'g', 'm', 'm', 'g', 'g', 'g'],
      [0, 'g', 'g', 'g', 'g', 'g', 'g', 0],
      [0, 0, 'g', 0, 0, 'g', 0, 0],
      [0, 0, 'g', 0, 0, 'g', 0, 0],
    ],
    palette: { g: '#5fffb0', e: '#0d0d1a', m: '#ff5faa' },
  },
  {
    name: 'Pixel Dragon',
    art: [
      [0, 0, 'b', 'b', 0, 0, 'r', 0],
      [0, 'b', 'b', 'b', 'b', 0, 'r', 'r'],
      ['b', 'b', 'w', 'b', 'b', 'b', 'b', 'b'],
      ['b', 'b', 'b', 'f', 'b', 'b', 'b', 'b'],
      [0, 'b', 'b', 'b', 'b', 'b', 'b', 0],
      [0, 0, 'b', 'b', 'b', 'b', 0, 0],
      [0, 'b', 0, 0, 0, 0, 'b', 0],
      ['b', 0, 0, 0, 0, 0, 0, 'b'],
    ],
    palette: { b: '#5fb4ff', w: '#fff', f: '#ff5f5f', r: '#ff8c00' },
  },
  {
    name: 'Ghost Knight',
    art: [
      [0, 0, 's', 's', 's', 's', 0, 0],
      [0, 's', 'w', 'w', 'w', 'w', 's', 0],
      [0, 's', 's', 'e', 's', 'e', 's', 0],
      ['s', 's', 's', 's', 's', 's', 's', 's'],
      [0, 's', 's', 's', 's', 's', 's', 0],
      [0, 's', 's', 'g', 'g', 's', 's', 0],
      [0, 's', 0, 's', 's', 0, 's', 0],
      [0, 's', 0, 0, 0, 0, 's', 0],
    ],
    palette: { s: '#d4d4ff', w: '#aaaadd', e: '#0d0d1a', g: '#5fffb0' },
  },
  {
    name: 'Solar Bear',
    art: [
      ['r', 0, 'r', 'r', 'r', 'r', 0, 'r'],
      ['r', 'r', 'r', 'r', 'r', 'r', 'r', 'r'],
      ['r', 'r', 'c', 'r', 'r', 'c', 'r', 'r'],
      ['r', 'r', 'r', 'r', 'r', 'r', 'r', 'r'],
      [0, 'r', 'r', 'n', 'n', 'r', 'r', 0],
      [0, 'r', 'r', 'r', 'r', 'r', 'r', 0],
      [0, 'r', 0, 0, 0, 0, 'r', 0],
      [0, 'r', 0, 0, 0, 0, 'r', 0],
    ],
    palette: { r: '#ff8c00', c: '#0d0d1a', n: '#ff5f5f' },
  },
];

function drawSprite(canvasEl, sprite, scale = 6, locked = false) {
  const ctx = canvasEl.getContext('2d');
  const size = 8 * scale;
  canvasEl.width = size;
  canvasEl.height = size;
  ctx.imageSmoothingEnabled = false;

  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const c = sprite.art[row][col];
      if (!c || c === 0) continue;
      const color = locked ? '#333' : sprite.palette[c];
      ctx.fillStyle = color;
      ctx.fillRect(col * scale, row * scale, scale, scale);
    }
  }

  if (locked) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, size, size);
  }
}

function getDayPctFromData(dayIdx, checked, activityCount) {
  if (!activityCount) return 0;
  const daySet = checked[dayIdx] ?? new Set();
  return Math.round((daySet.size / activityCount) * 100);
}

function getWeekStarsFromData(checked, activityCount, todayIndex) {
  let stars = 0;
  for (let i = 0; i <= todayIndex; i += 1) {
    if (getDayPctFromData(i, checked, activityCount) === 100 && activityCount > 0) stars += 1;
  }
  return stars;
}

function getWeekAvgFromData(checked, activityCount, todayIndex) {
  if (todayIndex < 0) return 0;
  let total = 0;
  for (let i = 0; i <= todayIndex; i += 1) {
    total += getDayPctFromData(i, checked, activityCount);
  }
  return Math.round(total / (todayIndex + 1));
}

function getMsgClass(pct) {
  if (pct === 100) return 'good';
  if (pct >= 50) return 'warn';
  return 'bad';
}

function getDailyMsg(pct) {
  if (pct === 100) return ['🌟', 'PERFECT DAY! You earned a star!'];
  if (pct >= 75) return ['🔥', 'Almost there! One last push!'];
  if (pct >= 50) return ['⚡', 'Halfway done! Keep the momentum!'];
  if (pct > 0) return ['💫', 'Every step counts - keep going!'];
  return ['👾', 'Your quest awaits - start now!'];
}

function getWeekMsg(pct) {
  if (pct >= 90) return ['🏆', 'LEGENDARY WEEK!'];
  if (pct >= 70) return ['🥇', 'Strong week ahead!'];
  if (pct >= 50) return ['🥈', 'Solid progress!'];
  return ['🥉', 'Build that streak!'];
}

export default function App() {
  const storedState = useMemo(() => loadStoredState(), []);
  const [isLoggedIn, setIsLoggedIn] = useState(storedState?.isLoggedIn ?? false);
  const [usernameInput, setUsernameInput] = useState('');
  const [displayName, setDisplayName] = useState(storedState?.displayName ?? '');

  const [activities, setActivities] = useState(() => (Array.isArray(storedState?.activities) ? storedState.activities : []));
  const [checked, setChecked] = useState(() => deserializeChecked(storedState?.checked));
  const [todayIndex, setTodayIndex] = useState(() => {
    if (typeof storedState?.todayIndex === 'number' && storedState.todayIndex >= 0 && storedState.todayIndex <= 6) {
      return storedState.todayIndex;
    }
    return (new Date().getDay() + 6) % 7;
  });
  const [showModal, setShowModal] = useState(false);
  const [newActivityName, setNewActivityName] = useState('');
  const [newActivityIcon, setNewActivityIcon] = useState(ICONS[0]);
  const [editingActivityId, setEditingActivityId] = useState(null);
  const [showReward, setShowReward] = useState(false);
  const [rewardText, setRewardText] = useState('');
  const [friends, setFriends] = useState(() => (Array.isArray(storedState?.friends) ? storedState.friends : []));
  const [incomingRequests, setIncomingRequests] = useState(() =>
    Array.isArray(storedState?.incomingRequests) ? storedState.incomingRequests : ['Maya', 'Jordan']
  );
  const [sentRequests, setSentRequests] = useState(() => (Array.isArray(storedState?.sentRequests) ? storedState.sentRequests : []));
  const [requestNameInput, setRequestNameInput] = useState('');
  const [posts, setPosts] = useState(() =>
    Array.isArray(storedState?.posts)
      ? storedState.posts.map((post) => ({ ...post, likes: Array.isArray(post.likes) ? post.likes : [] }))
      : []
  );
  const [pendingCollectibleShare, setPendingCollectibleShare] = useState('');
  const [showDailyQuote, setShowDailyQuote] = useState(false);
  const [dailyQuote, setDailyQuote] = useState('');
  const [lastQuoteDate, setLastQuoteDate] = useState(storedState?.lastQuoteDate ?? '');
  const [nextId, setNextId] = useState(() => {
    if (typeof storedState?.nextId === 'number' && storedState.nextId > 0) return storedState.nextId;
    if (!Array.isArray(storedState?.activities) || storedState.activities.length === 0) return 1;
    return Math.max(...storedState.activities.map((activity) => activity.id ?? 0)) + 1;
  });
  const [nextPostId, setNextPostId] = useState(() => {
    if (typeof storedState?.nextPostId === 'number' && storedState.nextPostId > 0) return storedState.nextPostId;
    if (!Array.isArray(storedState?.posts) || storedState.posts.length === 0) return 1;
    return Math.max(...storedState.posts.map((post) => post.id ?? 0)) + 1;
  });

  const loginInputRef = useRef(null);
  const inputRef = useRef(null);
  const spriteRefs = useRef([]);

  const pct = useMemo(
    () => getDayPctFromData(todayIndex, checked, activities.length),
    [activities.length, checked, todayIndex]
  );

  const weekStars = useMemo(
    () => getWeekStarsFromData(checked, activities.length, todayIndex),
    [activities.length, checked, todayIndex]
  );

  const weekAvg = useMemo(
    () => getWeekAvgFromData(checked, activities.length, todayIndex),
    [activities.length, checked, todayIndex]
  );

  const newCollectibles = Math.floor(weekStars / 5);
  const [msgIcon, msgText] = getDailyMsg(pct);
  const [wIcon, wText] = getWeekMsg(weekAvg);
  const suggestedIcons = useMemo(() => getSuggestedIcons(newActivityName), [newActivityName]);

  const barClass = pct === 100 ? '' : pct >= 50 ? ' warn' : ' danger';
  const pctColor = pct === 100 ? 'var(--accent)' : pct >= 50 ? 'var(--accent3)' : 'var(--accent2)';

  const todayDate = new Date();
  const dateStr = todayDate.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const communityDirectory = useMemo(() => {
    const byName = new Map();
    COMMUNITY_USERS.forEach((user) => byName.set(user.name, user.avatar));
    byName.set(displayName, '🧑');
    return byName;
  }, [displayName]);

  const feedPosts = useMemo(
    () => posts.filter((post) => post.author === displayName || friends.includes(post.author)),
    [displayName, friends, posts]
  );

  useEffect(() => {
    if (isLoggedIn || !loginInputRef.current) return;
    loginInputRef.current.focus();
  }, [isLoggedIn]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const payload = {
      isLoggedIn,
      displayName,
      activities,
      checked: serializeChecked(checked),
      todayIndex,
      nextId,
      friends,
      incomingRequests,
      sentRequests,
      posts,
      nextPostId,
      lastQuoteDate,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [
    activities,
    checked,
    displayName,
    friends,
    incomingRequests,
    isLoggedIn,
    nextId,
    nextPostId,
    posts,
    sentRequests,
    todayIndex,
    lastQuoteDate,
  ]);

  useEffect(() => {
    if (!showModal || !inputRef.current) return;
    inputRef.current.focus();
  }, [showModal]);

  useEffect(() => {
    if (!isLoggedIn) return;
    const todayKey = getDateKey();
    if (lastQuoteDate === todayKey) return;

    setDailyQuote(getQuoteForDate(todayKey));
    setShowDailyQuote(true);
    setLastQuoteDate(todayKey);
  }, [isLoggedIn, lastQuoteDate]);

  useEffect(() => {
    COLLECTIBLES.forEach((sprite, i) => {
      const canvas = spriteRefs.current[i];
      if (canvas) drawSprite(canvas, sprite, 5, i >= newCollectibles);
    });
  }, [newCollectibles]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight') setTodayIndex((prev) => Math.min(6, prev + 1));
      if (e.key === 'ArrowLeft') setTodayIndex((prev) => Math.max(0, prev - 1));
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleActivity = (id) => {
    setChecked((prev) => {
      const prevSet = new Set(prev[todayIndex] ?? []);
      const prevChecked = { ...prev, [todayIndex]: prevSet };
      const prevPct = getDayPctFromData(todayIndex, prevChecked, activities.length);

      if (prevSet.has(id)) prevSet.delete(id);
      else prevSet.add(id);

      const nextChecked = { ...prev, [todayIndex]: prevSet };
      const nextPct = getDayPctFromData(todayIndex, nextChecked, activities.length);

      if (nextPct === 100 && prevPct < 100 && activities.length > 0) {
        const prevStars = getWeekStarsFromData(prevChecked, activities.length, todayIndex);
        const nextStars = getWeekStarsFromData(nextChecked, activities.length, todayIndex);
        const prevCollectibles = Math.floor(prevStars / 5);
        const unlockedCollectibles = Math.floor(nextStars / 5);

        if (unlockedCollectibles > prevCollectibles && unlockedCollectibles - 1 < COLLECTIBLES.length) {
          setShowReward(true);
          setRewardText(COLLECTIBLES[unlockedCollectibles - 1].name);
          setPendingCollectibleShare(COLLECTIBLES[unlockedCollectibles - 1].name);
        }
      }

      return nextChecked;
    });
  };

  const deleteActivity = (event, id) => {
    event.stopPropagation();
    setActivities((prev) => prev.filter((a) => a.id !== id));

    setChecked((prev) => {
      const next = {};
      Object.keys(prev).forEach((day) => {
        const daySet = new Set(prev[day]);
        daySet.delete(id);
        next[day] = daySet;
      });
      return next;
    });
  };

  const openAddModal = () => {
    setShowModal(true);
    setEditingActivityId(null);
    setNewActivityName('');
    setNewActivityIcon(ICONS[0]);
  };

  const openEditModal = (event, activity) => {
    event.stopPropagation();
    setShowModal(true);
    setEditingActivityId(activity.id);
    setNewActivityName(activity.name);
    setNewActivityIcon(activity.icon);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingActivityId(null);
    setNewActivityName('');
    setNewActivityIcon(ICONS[0]);
  };

  const saveActivity = () => {
    const name = newActivityName.trim();
    if (!name) return;

    if (editingActivityId !== null) {
      setActivities((prev) =>
        prev.map((activity) =>
          activity.id === editingActivityId ? { ...activity, name, icon: newActivityIcon } : activity
        )
      );
      closeModal();
      return;
    }

    setActivities((prev) => [...prev, { id: nextId, name, icon: newActivityIcon }]);
    setNextId((prev) => prev + 1);
    closeModal();
  };

  const addPost = (icon, text) => {
    const content = text.trim();
    if (!content) return;

    const post = {
      id: nextPostId,
      author: displayName,
      icon,
      text: content,
      timestamp: Date.now(),
      likes: [],
    };
    setPosts((prev) => [post, ...prev]);
    setNextPostId((prev) => prev + 1);
  };

  const sendFriendRequest = (name) => {
    if (friends.includes(name) || sentRequests.includes(name) || incomingRequests.includes(name)) return;
    setSentRequests((prev) => [...prev, name]);
  };

  const submitFriendRequest = () => {
    const cleaned = requestNameInput.trim();
    if (!cleaned) return;
    if (cleaned === displayName) return;
    sendFriendRequest(cleaned);
    setRequestNameInput('');
  };

  const acceptFriendRequest = (name) => {
    setIncomingRequests((prev) => prev.filter((user) => user !== name));
    setFriends((prev) => (prev.includes(name) ? prev : [...prev, name]));
  };

  const declineFriendRequest = (name) => {
    setIncomingRequests((prev) => prev.filter((user) => user !== name));
  };

  const cancelRequest = (name) => {
    setSentRequests((prev) => prev.filter((user) => user !== name));
  };

  const removeFriend = (name) => {
    setFriends((prev) => prev.filter((user) => user !== name));
  };

  const shareUnlockedCollectible = () => {
    if (!pendingCollectibleShare) return;
    addPost('🏆', `Unlocked collectible: ${pendingCollectibleShare}!`);
    setPendingCollectibleShare('');
    setShowReward(false);
  };

  const toggleLike = (postId) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const likes = Array.isArray(post.likes) ? post.likes : [];
        const liked = likes.includes(displayName);
        return {
          ...post,
          likes: liked ? likes.filter((name) => name !== displayName) : [...likes, displayName],
        };
      })
    );
  };

  const login = () => {
    const cleaned = usernameInput.trim();
    if (!cleaned) return;
    setDisplayName(cleaned);
    setIsLoggedIn(true);
  };

  const logout = () => {
    setIsLoggedIn(false);
    setUsernameInput('');
  };

  const closeReward = () => {
    setShowReward(false);
    setPendingCollectibleShare('');
  };

  if (!isLoggedIn) {
    return (
      <div className="app app-login">
        <div className="panel login-panel">
          <div className="logo">
            PIXEL<span>WELL</span>
            <br />
            TRACKER
          </div>
          <div className="panel-title">TEMP LOGIN</div>
          <p className="login-copy">Quick temporary access while we build full auth.</p>
          <input
            ref={loginInputRef}
            className="login-input"
            type="text"
            placeholder="Enter your name..."
            value={usernameInput}
            onChange={(e) => setUsernameInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') login();
            }}
          />
          <button className="add-btn login-btn" onClick={login}>
            [ ENTER APP ]
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {showReward ? (
        <div className="reward-banner">
          <div style={{ fontSize: '40px' }}>🎁</div>
          <div className="reward-text">
            NEW COLLECTIBLE UNLOCKED!
            <br />
            {rewardText}
          </div>
          <button className="reward-share" onClick={shareUnlockedCollectible}>
            SHARE
          </button>
          <button className="reward-close" onClick={closeReward}>
            ✕ CLOSE
          </button>
        </div>
      ) : null}
      {showDailyQuote ? (
        <div className={`quote-banner ${showReward ? 'stacked' : ''}`}>
          <div className="quote-title">DAILY INSPIRATION</div>
          <div className="quote-text">"{dailyQuote}"</div>
          <button className="reward-close" onClick={() => setShowDailyQuote(false)}>
            CLOSE
          </button>
        </div>
      ) : null}

      <div className="app">
        <div className="header">
          <div className="logo">
            PIXEL<span>WELL</span>
            <br />
            TRACKER
          </div>
          <div className="header-right">
            <div className="date-pill">{dateStr}</div>
            <button className="logout-btn" onClick={logout}>
              {displayName} - LOGOUT
            </button>
          </div>
        </div>

        <div className="panel">
          <div className="panel-title">TODAY&apos;S QUEST</div>

          <div className="progress-area">
            <div className="progress-bar-wrap" style={{ flex: 1 }}>
              <div className={`progress-bar-fill${barClass}`} style={{ width: `${pct}%` }} />
            </div>
            <div className="progress-pct" style={{ color: pctColor }}>
              {pct}%
            </div>
          </div>

          <div className={`msg-box ${getMsgClass(pct)}`}>
            <span style={{ fontSize: '22px' }}>{msgIcon}</span>
            <span>{msgText}</span>
          </div>

          <div className="activity-list">
            {activities.length === 0 ? (
              <div className="empty-state">
                <span className="cursor">Add your first activity</span>
              </div>
            ) : (
              activities.map((activity) => {
                const done = checked[todayIndex]?.has(activity.id);
                return (
                  <div
                    key={activity.id}
                    className={`activity-item ${done ? 'done' : ''}`}
                    onClick={() => toggleActivity(activity.id)}
                  >
                    <div className="pixel-check">{done ? '✓' : ''}</div>
                    <div className="act-icon">{activity.icon}</div>
                    <div className="act-name">{activity.name}</div>
                    <div className="act-actions">
                      <button className="act-edit" onClick={(event) => openEditModal(event, activity)}>
                        ✎
                      </button>
                      <button className="act-delete" onClick={(event) => deleteActivity(event, activity.id)}>
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <button className="add-btn" onClick={openAddModal}>
            [ + ADD ACTIVITY ]
          </button>
        </div>

        <div className="panel">
          <div className="panel-title">THIS WEEK&apos;S JOURNEY</div>

          <div className="week-grid">
            {DAYS.map((day, i) => {
              const dayPct = i <= todayIndex ? getDayPctFromData(i, checked, activities.length) : null;
              const isFull = dayPct === 100 && activities.length > 0;
              const isToday = i === todayIndex;

              return (
                <div key={day} className={`day-cell ${isToday ? 'today' : ''}`}>
                  <div className="day-label">{day}</div>
                  <div className="day-pct">{dayPct !== null ? `${dayPct}%` : '--'}</div>
                  <div className={`star-icon ${isFull ? 'earned' : ''}`}>⭐</div>
                </div>
              );
            })}
          </div>

          <div className="weekly-summary">
            <div className="stars-count">
              ⭐ {weekStars}/7
              <br />
              <span style={{ fontSize: '8px', color: 'var(--dim)' }}>STARS</span>
            </div>
            <div className="weekly-bar-wrap">
              <div className="weekly-bar-fill" style={{ width: `${weekAvg}%` }} />
            </div>
            <div style={{ fontFamily: "'Press Start 2P', monospace", fontSize: '9px', color: 'var(--accent3)' }}>
              {wIcon} {weekAvg}%
              <br />
              <span style={{ fontSize: '7px', color: 'var(--dim)' }}>{wText}</span>
            </div>
          </div>

          <div className="stars-progress-box">
            <div className="stars-progress-title">WEEKLY STARS PROGRESS - 5 STARS = COLLECTIBLE</div>
            <div className="stars-progress-row">
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={`star-${i}`} className="stars-progress-star" style={{ filter: i < weekStars ? 'none' : 'grayscale(1) brightness(0.3)' }}>
                  ⭐
                </span>
              ))}
              <div className="stars-progress-fill-bg">
                <div className="stars-progress-fill" style={{ width: `${(Math.min(weekStars, 5) / 5) * 100}%` }} />
              </div>
              <span className="stars-progress-count">{Math.min(weekStars, 5)}/5</span>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-title">FRIENDS NETWORK</div>

          <div className="social-grid">
            <div className="social-card">
              <div className="social-card-title">INCOMING REQUESTS</div>
              {incomingRequests.length === 0 ? (
                <div className="social-empty">No pending requests.</div>
              ) : (
                incomingRequests.map((name) => (
                  <div className="person-row" key={`in-${name}`}>
                    <div>
                      <span className="person-avatar">{communityDirectory.get(name) ?? '👤'}</span> {name}
                    </div>
                    <div className="person-actions">
                      <button className="mini-btn mini-accept" onClick={() => acceptFriendRequest(name)}>
                        Accept
                      </button>
                      <button className="mini-btn mini-ghost" onClick={() => declineFriendRequest(name)}>
                        Decline
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="social-card">
              <div className="social-card-title">SEND REQUEST BY NAME</div>
              <div className="person-form">
                <input
                  className="person-input"
                  type="text"
                  placeholder="Type username..."
                  value={requestNameInput}
                  onChange={(event) => setRequestNameInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') submitFriendRequest();
                  }}
                />
                <button className="mini-btn mini-accent" onClick={submitFriendRequest}>
                  Send
                </button>
              </div>
              <div className="social-empty">Users will appear after they accept your request.</div>
            </div>

            <div className="social-card">
              <div className="social-card-title">YOUR FRIENDS</div>
              {friends.length === 0 ? (
                <div className="social-empty">Accept requests to build your network.</div>
              ) : (
                friends.map((name) => (
                  <div className="person-row" key={`friend-${name}`}>
                    <div>
                      <span className="person-avatar">{communityDirectory.get(name) ?? '👤'}</span> {name}
                    </div>
                    <button className="mini-btn mini-ghost" onClick={() => removeFriend(name)}>
                      Remove
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="social-card">
              <div className="social-card-title">SENT REQUESTS</div>
              {sentRequests.length === 0 ? (
                <div className="social-empty">No outgoing requests.</div>
              ) : (
                sentRequests.map((name) => (
                  <div className="person-row" key={`sent-${name}`}>
                    <div>
                      <span className="person-avatar">{communityDirectory.get(name) ?? '👤'}</span> {name}
                    </div>
                    <button className="mini-btn mini-ghost" onClick={() => cancelRequest(name)}>
                      Cancel
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-title">SHARED ACCOMPLISHMENTS</div>

          <div className="feed-list">
            {feedPosts.length === 0 ? (
              <div className="social-empty">No posts yet. Share your next unlocked collectible.</div>
            ) : (
              feedPosts.map((post) => {
                const likes = Array.isArray(post.likes) ? post.likes : [];
                const isLiked = likes.includes(displayName);
                return (
                  <div className="feed-item" key={`post-${post.id}`}>
                    <div className="feed-head">
                      <div>
                        <span className="person-avatar">{communityDirectory.get(post.author) ?? '👤'}</span>{' '}
                        <strong>{post.author}</strong>
                      </div>
                      <span className="feed-time">{formatTimeLabel(post.timestamp)}</span>
                    </div>
                    <div className="feed-text">
                      <span className="feed-icon">{post.icon}</span> {post.text}
                    </div>
                    <button
                      className={`mini-btn ${isLiked ? 'mini-accept' : 'mini-ghost'}`}
                      onClick={() => toggleLike(post.id)}
                    >
                      {isLiked ? 'Liked' : 'Like'} ({likes.length})
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-title">COLLECTIBLES</div>
          <div className="trophy-counter">🏆 {newCollectibles} / {COLLECTIBLES.length} UNLOCKED</div>
          <div className="trophy-sub">Earn 5 stars/week to unlock pixel companions</div>

          <div className="collectible-display">
            {COLLECTIBLES.map((collectible, i) => {
              const unlocked = i < newCollectibles;
              return (
                <div className="pixel-sprite" key={collectible.name}>
                  <canvas
                    className={`pixel-canvas ${unlocked ? '' : 'locked-sprite'}`}
                    ref={(el) => {
                      spriteRefs.current[i] = el;
                    }}
                  />
                  <div className={`sprite-label ${unlocked ? 'unlocked' : ''}`}>{unlocked ? collectible.name : '???'}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {showModal ? (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && closeModal()}>
          <div className="modal">
            <div className="modal-title">{editingActivityId !== null ? 'EDIT ACTIVITY' : '+ NEW ACTIVITY'}</div>
            <input
              ref={inputRef}
              type="text"
              placeholder="Activity name..."
              value={newActivityName}
              onChange={(e) => setNewActivityName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveActivity();
              }}
            />

            <label className="icon-pick-label">SUGGESTED</label>
            <div className="icon-grid suggested-grid">
              {suggestedIcons.map((icon, index) => (
                <button
                  type="button"
                  key={`suggested-${icon}-${index}`}
                  className={`icon-btn ${newActivityIcon === icon ? 'selected' : ''}`}
                  onClick={() => setNewActivityIcon(icon)}
                >
                  {icon}
                </button>
              ))}
            </div>

            <label className="icon-pick-label">PICK AN ICON</label>

            <div className="icon-grid">
              {ICONS.map((icon, index) => (
                <button
                  type="button"
                  key={`${icon}-${index}`}
                  className={`icon-btn ${newActivityIcon === icon ? 'selected' : ''}`}
                  onClick={() => setNewActivityIcon(icon)}
                >
                  {icon}
                </button>
              ))}
            </div>

            <div className="modal-btns">
              <button className="btn-primary" onClick={saveActivity}>
                {editingActivityId !== null ? 'SAVE' : 'ADD IT'}
              </button>
              <button className="btn-cancel" onClick={closeModal}>
                CANCEL
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
