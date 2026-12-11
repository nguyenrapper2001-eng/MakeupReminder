import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  AppState,
  Easing,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Notifications from 'expo-notifications';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';

const STORAGE_KEYS = {
  BOOKINGS: '@makeup_bookings_v1',
  ARTIST_NAME: '@makeup_artist_name_v1',
  RINGTONE: '@makeup_ringtone_v1',
  EXPENSES: '@makeup_expenses_v1',
  CHECKLIST: '@makeup_checklist_v1',
  THEME: '@makeup_theme_v1',
};

const ALARM_CATEGORY_ID = 'ALARM_CATEGORY';
const REPEAT_ALARM_COUNT = 10;
const REPEAT_INTERVAL_SEC = 32;

const THEMES = {
  rose: {
    name: 'Hồng cánh sen',
    bg: '#fdf2f8',
    hero: '#db2777',
    heroBorder: '#f472b6',
    primary: '#db2777',
    primaryDark: '#be185d',
    cardBorder: '#fbcfe8',
    softBg: '#fff9fb',
  },
  pastel: {
    name: 'Hồng Pastel',
    bg: '#fff5f7',
    hero: '#f472b6',
    heroBorder: '#fbcfe8',
    primary: '#ec4899',
    primaryDark: '#be185d',
    cardBorder: '#fce7f3',
    softBg: '#fffafb',
  },
  lavender: {
    name: 'Tím Lavender',
    bg: '#f5f3ff',
    hero: '#7c3aed',
    heroBorder: '#c4b5fd',
    primary: '#7c3aed',
    primaryDark: '#5b21b6',
    cardBorder: '#ddd6fe',
    softBg: '#faf8ff',
  },
  gold: {
    name: 'Vàng Hồng Luxury',
    bg: '#fffbeb',
    hero: '#b45309',
    heroBorder: '#fcd34d',
    primary: '#d97706',
    primaryDark: '#92400e',
    cardBorder: '#fde68a',
    softBg: '#fffdf5',
  },
};

const SERVICE_PRESETS = [
  { label: '👰 Cô dâu', note: 'Makeup Cô dâu', price: '1500000' },
  { label: '🥂 Đi tiệc', note: 'Makeup Đi tiệc', price: '500000' },
  { label: '📸 Chụp ảnh', note: 'Makeup Chụp ảnh', price: '700000' },
  { label: '🎓 Kỷ yếu', note: 'Makeup Kỷ yếu', price: '400000' },
];

const SKIN_STYLE_TAGS = ['Da dầu', 'Da khô', 'Tone Hàn', 'Tone Tây', 'Nhẹ nhàng', 'Cá tính'];

const ALARM_OFFSETS = [
  { label: 'Đúng giờ', minutes: 0 },
  { label: 'Trước 30p', minutes: 30 },
  { label: 'Trước 1h', minutes: 60 },
];

const DEFAULT_CHECKLIST = [
  { id: '1', label: '💄 Cốp son, phấn, kem nền', done: false },
  { id: '2', label: '👁️ Mi giả, keo dán mi, kích mí', done: false },
  { id: '3', label: '💇‍♀️ Máy uốn/duỗi tóc & kẹp tăm', done: false },
  { id: '4', label: '💡 Đèn trợ sáng & gương', done: false },
  { id: '5', label: '🧴 Nước tẩy trang, bông, xịt khoáng', done: false },
  { id: '6', label: '🔋 Sạc dự phòng & dây sạc', done: false },
];

const RINGTONES = [
  { id: 'NHAC1.wav', label: 'Nhạc chuông 1', file: require('./assets/sounds/NHAC1.wav') },
  { id: 'NHAC2.wav', label: 'Nhạc chuông 2', file: require('./assets/sounds/NHAC2.wav') },
  { id: 'NHAC3.wav', label: 'Nhạc chuông 3', file: require('./assets/sounds/NHAC3.wav') },
  { id: 'NHAC4.wav', label: 'Nhạc chuông 4', file: require('./assets/sounds/NHAC4.wav') },
  { id: 'NHAC5.wav', label: 'Nhạc chuông 5', file: require('./assets/sounds/NHAC5.wav') },
  { id: 'NHAC6.wav', label: 'Nhạc chuông 6', file: require('./assets/sounds/NHAC6.wav') },
  { id: 'NHAC7.wav', label: 'Nhạc chuông 7', file: require('./assets/sounds/NHAC7.wav') },
  { id: 'NHAC8.wav', label: 'Nhạc chuông 8', file: require('./assets/sounds/NHAC8.wav') },
  { id: 'NHAC9.wav', label: 'Nhạc chuông 9', file: require('./assets/sounds/NHAC9.wav') },
  { id: 'NHAC10.wav', label: 'Nhạc chuông 10', file: require('./assets/sounds/NHAC10.wav') },
];

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function formatDateTime(isoString) {
  const d = new Date(isoString);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())} • ${pad(d.getDate())}/${pad(
    d.getMonth() + 1
  )}/${d.getFullYear()}`;
}

function formatMoney(val) {
  const num = Number(String(val || 0).replace(/[^\d]/g, '')) || 0;
  return num.toLocaleString('vi-VN') + 'đ';
}

function formatShortMoney(num) {
  if (!num || num <= 0) return '0';
  if (num >= 1000000) {
    const m = num / 1000000;
    return (Number.isInteger(m) ? m : m.toFixed(1)) + 'tr';
  }
  if (num >= 1000) return Math.round(num / 1000) + 'k';
  return String(num);
}

function parseNum(val) {
  return Number(String(val || 0).replace(/[^\d]/g, '')) || 0;
}

function isSameDay(d1, d2) {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

function getBookingEarned(b) {
  if (!b.isDone) return 0;
  if (typeof b.receivedAmount === 'number') return b.receivedAmount;
  return b.price || 0;
}

export default function App() {
  const [artistName, setArtistName] = useState('Tuyền Tuyền');
  const [themeKey, setThemeKey] = useState('rose');
  const theme = THEMES[themeKey] || THEMES.rose;

  const [bookings, setBookings] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [checklist, setChecklist] = useState(DEFAULT_CHECKLIST);
  const [selectedRingtone, setSelectedRingtone] = useState('NHAC1.wav');
  const [hideMoney, setHideMoney] = useState(false);

  // Filter & Search
  const [activeTab, setActiveTab] = useState('upcoming');
  const [searchQuery, setSearchQuery] = useState('');

  // Form states
  const [editingId, setEditingId] = useState(null);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [clientSocial, setClientSocial] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [price, setPrice] = useState('');
  const [deposit, setDeposit] = useState('');
  const [notes, setNotes] = useState('');
  const [alarmOffsetMin, setAlarmOffsetMin] = useState(0);
  const [appointmentDate, setAppointmentDate] = useState(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() + 10, 0, 0);
    return d;
  });
  const [showIosPicker, setShowIosPicker] = useState(false);

  // Modals
  const [nameModalVisible, setNameModalVisible] = useState(false);
  const [tempArtistName, setTempArtistName] = useState('');
  const [ringtoneModalVisible, setRingtoneModalVisible] = useState(false);
  const [previewPlayingId, setPreviewPlayingId] = useState(null);
  const [themeModalVisible, setThemeModalVisible] = useState(false);
  const [checklistModalVisible, setChecklistModalVisible] = useState(false);
  const [newCheckItem, setNewCheckItem] = useState('');
  const [expenseModalVisible, setExpenseModalVisible] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [backupModalVisible, setBackupModalVisible] = useState(false);
  const [restoreText, setRestoreText] = useState('');

  // Modal xác nhận Thành công + tiền nhận được
  const [completeModalVisible, setCompleteModalVisible] = useState(false);
  const [completingBooking, setCompletingBooking] = useState(null);
  const [receivedInput, setReceivedInput] = useState('');

  // Modal Biểu đồ Hàng tháng & Hàng năm
  const [chartModalVisible, setChartModalVisible] = useState(false);
  const [chartMode, setChartMode] = useState('month'); // 'month' | 'year'
  const [chartYear, setChartYear] = useState(new Date().getFullYear());

  // Countdown tick & Test alarm
  const [nowTick, setNowTick] = useState(Date.now());
  const [testNotifIds, setTestNotifIds] = useState([]);

  const player = useAudioPlayer(null);

  // Animations
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const floatAnim1 = useRef(new Animated.Value(0)).current;
  const floatAnim2 = useRef(new Animated.Value(0)).current;
  const sparkleAnim1 = useRef(new Animated.Value(0.25)).current;
  const sparkleAnim2 = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.18,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim1, {
          toValue: -8,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim1, {
          toValue: 5,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim2, {
          toValue: 6,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim2, {
          toValue: -7,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(sparkleAnim1, { toValue: 1, duration: 950, useNativeDriver: true }),
        Animated.timing(sparkleAnim1, { toValue: 0.25, duration: 950, useNativeDriver: true }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(sparkleAnim2, { toValue: 0.25, duration: 1050, useNativeDriver: true }),
        Animated.timing(sparkleAnim2, { toValue: 1, duration: 1050, useNativeDriver: true }),
      ])
    ).start();
  }, [pulseAnim, floatAnim1, floatAnim2, sparkleAnim1, sparkleAnim2]);

  const cancelNotificationIds = async (ids = []) => {
    for (const id of ids) {
      try {
        await Notifications.cancelScheduledNotificationAsync(id);
      } catch (_) {}
    }
  };

  // Tự hủy các hồi chuông 2-3-4-5 khi người dùng mở app lúc chuông đang réo
  const silenceCurrentlyRingingAlarms = () => {
    const now = Date.now();
    setTestNotifIds((prev) => {
      if (prev.length) {
        cancelNotificationIds(prev);
        Notifications.dismissAllNotificationsAsync().catch(() => {});
      }
      return [];
    });

    setBookings((prev) => {
      let changed = false;
      const next = prev.map((b) => {
        if (!b.alarmDismissed && b.notificationIds?.length) {
          const apptMs = new Date(b.dateIso).getTime();
          const alarmStartMs = apptMs - (b.alarmOffsetMin || 0) * 60 * 1000;
          const alarmEndMs = alarmStartMs + REPEAT_ALARM_COUNT * REPEAT_INTERVAL_SEC * 1000 + 15000;
          if (now >= alarmStartMs - 5000 && now <= alarmEndMs) {
            cancelNotificationIds(b.notificationIds);
            changed = true;
            return { ...b, notificationIds: [], alarmDismissed: true };
          }
        }
        return b;
      });
      if (changed) {
        AsyncStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(next));
        Notifications.dismissAllNotificationsAsync().catch(() => {});
        return next;
      }
      return prev;
    });
  };

  useEffect(() => {
    const init = async () => {
      try {
        await setAudioModeAsync({ playsInSilentMode: true });
      } catch (e) {}

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync({
          ios: { allowAlert: true, allowSound: true, allowBadge: true },
        });
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        Alert.alert(
          'Cần quyền thông báo',
          'Hãy bật Thông báo cho Lịch Makeup trong Cài đặt iPhone để chuông báo thức hoạt động.'
        );
      }

      await Notifications.setNotificationCategoryAsync(ALARM_CATEGORY_ID, [
        {
          identifier: 'STOP_ALARM',
          buttonTitle: '🔕 Tắt chuông báo',
          options: { opensAppToForeground: false, isDestructive: true },
        },
      ]);

      try {
        const [savedBookings, savedName, savedTone, savedExp, savedCheck, savedTheme] =
          await Promise.all([
            AsyncStorage.getItem(STORAGE_KEYS.BOOKINGS),
            AsyncStorage.getItem(STORAGE_KEYS.ARTIST_NAME),
            AsyncStorage.getItem(STORAGE_KEYS.RINGTONE),
            AsyncStorage.getItem(STORAGE_KEYS.EXPENSES),
            AsyncStorage.getItem(STORAGE_KEYS.CHECKLIST),
            AsyncStorage.getItem(STORAGE_KEYS.THEME),
          ]);
        if (savedBookings) setBookings(JSON.parse(savedBookings));
        if (savedName) setArtistName(savedName);
        if (savedTone) setSelectedRingtone(savedTone);
        if (savedExp) setExpenses(JSON.parse(savedExp));
        if (savedCheck) setChecklist(JSON.parse(savedCheck));
        if (savedTheme && THEMES[savedTheme]) setThemeKey(savedTheme);
      } catch (e) {}
    };

    init();

    // Khi bấm vào thông báo hoặc nút "Tắt chuông báo" -> hủy sạch lần 2-3-4-5...
    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response?.notification?.request?.content?.data;
      Notifications.dismissAllNotificationsAsync().catch(() => {});
      if (data?.isTestAlarm) {
        stopTestAlarm(true);
      } else if (data?.bookingId) {
        dismissBookingAlarm(data.bookingId, true);
      }
    });

    // Khi người dùng thức dậy và mở app lên -> tự hủy các lần réo còn lại
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        setNowTick(Date.now());
        silenceCurrentlyRingingAlarms();
      }
    });

    return () => {
      responseSub.remove();
      appStateSub.remove();
    };
  }, []);

  const persistBookings = async (nextBookings) => {
    setBookings(nextBookings);
    await AsyncStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(nextBookings));
  };

  const scheduleBookingAlarm = async (booking, ringtoneFile) => {
    const now = Date.now();
    const apptMs = new Date(booking.dateIso).getTime();
    const offsetMs = (booking.alarmOffsetMin || 0) * 60 * 1000;
    const targetMs = apptMs - offsetMs;
    const startMs = targetMs > now + 3000 ? targetMs : apptMs > now + 3000 ? now + 4000 : null;
    const scheduledIds = [];

    if (!startMs) return scheduledIds;

    for (let i = 0; i < REPEAT_ALARM_COUNT; i++) {
      const triggerMs = startMs + i * REPEAT_INTERVAL_SEC * 1000;
      const idRepeat = await Notifications.scheduleNotificationAsync({
        content: {
          title: `⏰ ĐẾN GIỜ MAKEUP RỒI! (Lần ${i + 1}/${REPEAT_ALARM_COUNT})`,
          body: `Khách: ${booking.clientName} • ${formatDateTime(booking.dateIso)}${
            booking.clientAddress ? `\n📍 ${booking.clientAddress}` : ''
          }${booking.notes ? `\n💎 ${booking.notes}` : ''}\n👉 Bấm vào để TẮT các lần nhắc tiếp theo!`,
          sound: ringtoneFile,
          categoryIdentifier: ALARM_CATEGORY_ID,
          interruptionLevel: 'timeSensitive',
          data: { bookingId: booking.id, burstIndex: i + 1 },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(triggerMs),
        },
      });
      scheduledIds.push(idRepeat);
    }
    return scheduledIds;
  };

  const dismissBookingAlarm = async (bookingId, silent = false) => {
    Notifications.dismissAllNotificationsAsync().catch(() => {});
    setBookings((prev) => {
      const target = prev.find((b) => b.id === bookingId);
      if (target?.notificationIds?.length) cancelNotificationIds(target.notificationIds);
      const next = prev.map((b) =>
        b.id === bookingId ? { ...b, notificationIds: [], alarmDismissed: true } : b
      );
      AsyncStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(next));
      if (!silent && target) {
        Alert.alert('🔕 Đã tắt chuông', `Đã hủy toàn bộ lần nhắc tiếp theo cho khách ${target.clientName}.`);
      }
      return next;
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setClientName('');
    setClientPhone('');
    setClientAddress('');
    setClientSocial('');
    setSelectedTags([]);
    setPrice('');
    setDeposit('');
    setNotes('');
    setAlarmOffsetMin(0);
    setShowIosPicker(false);
  };

  const commitSaveBooking = async () => {
    const existing = editingId ? bookings.find((b) => b.id === editingId) : null;
    if (existing?.notificationIds?.length) {
      await cancelNotificationIds(existing.notificationIds);
    }

    const bookingObj = {
      id: editingId || `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      clientAddress: clientAddress.trim(),
      clientSocial: clientSocial.trim(),
      tags: selectedTags,
      price: parseNum(price),
      deposit: parseNum(deposit),
      isPaidFull: existing?.isPaidFull || false,
      isDone: existing?.isDone || false,
      receivedAmount: existing?.receivedAmount,
      completedAt: existing?.completedAt || null,
      notes: notes.trim(),
      alarmOffsetMin,
      dateIso: appointmentDate.toISOString(),
      notificationIds: [],
      alarmDismissed: false,
    };

    if (!bookingObj.isDone) {
      bookingObj.notificationIds = await scheduleBookingAlarm(bookingObj, selectedRingtone);
    }

    const filtered = editingId ? bookings.filter((b) => b.id !== editingId) : bookings;
    const next = [bookingObj, ...filtered].sort(
      (a, b) => new Date(a.dateIso).getTime() - new Date(b.dateIso).getTime()
    );
    await persistBookings(next);
    resetForm();

    Alert.alert(
      editingId ? '✅ Đã cập nhật lịch' : '✅ Đã lưu lịch hẹn',
      'Đến giờ chuông sẽ réo, chỉ cần chạm vào thông báo là tắt sạch các hồi sau!'
    );
  };

  const handleSaveBooking = async () => {
    if (!clientName.trim()) {
      Alert.alert('Thiếu thông tin', 'Bạn nhập tên khách hàng trước nhé!');
      return;
    }
    const targetMs = appointmentDate.getTime();
    if (targetMs <= Date.now() + 3000) {
      Alert.alert('Giờ hẹn không hợp lệ', 'Vui lòng chọn thời gian lớn hơn hiện tại.');
      return;
    }

    const conflict = bookings.find(
      (b) =>
        b.id !== editingId &&
        !b.isDone &&
        Math.abs(new Date(b.dateIso).getTime() - targetMs) < 90 * 60 * 1000
    );

    if (conflict) {
      Alert.alert(
        '⚠️ Cảnh báo sát giờ',
        `Bạn đã có lịch của khách "${conflict.clientName}" lúc ${formatDateTime(
          conflict.dateIso
        )} (cách chưa tới 90 phút). Vẫn lưu lịch này chứ?`,
        [
          { text: 'Xem lại', style: 'cancel' },
          { text: 'Vẫn lưu', onPress: commitSaveBooking },
        ]
      );
      return;
    }

    await commitSaveBooking();
  };

  const startEditBooking = (item) => {
    setEditingId(item.id);
    setClientName(item.clientName || '');
    setClientPhone(item.clientPhone || item.clientContact || '');
    setClientAddress(item.clientAddress || '');
    setClientSocial(item.clientSocial || '');
    setSelectedTags(item.tags || []);
    setPrice(item.price ? String(item.price) : '');
    setDeposit(item.deposit ? String(item.deposit) : '');
    setNotes(item.notes || '');
    setAlarmOffsetMin(item.alarmOffsetMin || 0);
    setAppointmentDate(new Date(item.dateIso));
    setShowIosPicker(true);
  };

  // Mở bảng xác nhận Thành công & nhập số tiền nhận được
  const openCompleteModal = (item) => {
    setCompletingBooking(item);
    const defaultAmt =
      typeof item.receivedAmount === 'number' ? item.receivedAmount : item.price || 0;
    setReceivedInput(defaultAmt ? String(defaultAmt) : '');
    setCompleteModalVisible(true);
  };

  const confirmCompleteOrder = async () => {
    if (!completingBooking) return;
    const amt = parseNum(receivedInput);
    if (completingBooking.notificationIds?.length) {
      await cancelNotificationIds(completingBooking.notificationIds);
    }
    const next = bookings.map((b) =>
      b.id === completingBooking.id
        ? {
            ...b,
            isDone: true,
            isPaidFull: true,
            receivedAmount: amt,
            completedAt: b.completedAt || new Date().toISOString(),
            notificationIds: [],
            alarmDismissed: true,
          }
        : b
    );
    await persistBookings(next);
    setCompleteModalVisible(false);
    setCompletingBooking(null);
    Alert.alert('🎉 Đơn hàng thành công!', `Đã cộng ${formatMoney(amt)} vào thu nhập tháng.`);
  };

  const handleDeleteBooking = (booking) => {
    Alert.alert('Xóa lịch hẹn?', `Xóa lịch của khách ${booking.clientName}?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          await cancelNotificationIds(booking.notificationIds || []);
          await persistBookings(bookings.filter((b) => b.id !== booking.id));
        },
      },
    ]);
  };

  const handleShareReminder = async (item) => {
    const remaining = Math.max(0, (item.price || 0) - (item.deposit || 0));
    const msg = `Em chào ${item.clientName} ạ 💖\nEm xin nhắc nhẹ lịch makeup của mình vào lúc ${formatDateTime(
      item.dateIso
    )}${item.clientAddress ? ` tại ${item.clientAddress}` : ''}.${
      remaining > 0 ? `\n(Chi phí còn lại: ${formatMoney(remaining)})` : ''
    }\nCó thay đổi gì chị nhắn em sớm nha ✨`;
    await Share.share({ message: msg });
  };

  const handleTestNotification = async () => {
    await cancelNotificationIds(testNotifIds);
    const ids = [];
    const baseMs = Date.now();
    for (let i = 0; i < 4; i++) {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: `🔔 Test Chuông Báo Lặp (${i + 1}/4)`,
          body: 'Bấm vào thông báo này để hủy sạch các lần 2-3-4 ngay!',
          sound: selectedRingtone,
          categoryIdentifier: ALARM_CATEGORY_ID,
          interruptionLevel: 'timeSensitive',
          data: { isTestAlarm: true },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(baseMs + (5 + i * REPEAT_INTERVAL_SEC) * 1000),
        },
      });
      ids.push(id);
    }
    setTestNotifIds(ids);
    Alert.alert(
      '🔔 Đã hẹn Test 5 giây',
      'Khóa màn hình ngay! Khi lần 1 kêu, bấm vào thông báo là lần 2-3-4 sẽ tự hủy hết.'
    );
  };

  const stopTestAlarm = async (silent = false) => {
    Notifications.dismissAllNotificationsAsync().catch(() => {});
    setTestNotifIds((prev) => {
      if (prev.length) cancelNotificationIds(prev);
      return [];
    });
    if (!silent) Alert.alert('🔕 Đã tắt Test', 'Đã hủy các hồi chuông Test còn lại.');
  };

  const handleSelectRingtone = async (toneId) => {
    setSelectedRingtone(toneId);
    await AsyncStorage.setItem(STORAGE_KEYS.RINGTONE, toneId);
    const updated = [];
    for (const b of bookings) {
      if (!b.alarmDismissed && !b.isDone && new Date(b.dateIso).getTime() > Date.now()) {
        await cancelNotificationIds(b.notificationIds || []);
        const newIds = await scheduleBookingAlarm(b, toneId);
        updated.push({ ...b, notificationIds: newIds });
      } else {
        updated.push(b);
      }
    }
    await persistBookings(updated);
  };

  const handlePreviewTone = (item) => {
    try {
      if (previewPlayingId === item.id) {
        player.pause();
        setPreviewPlayingId(null);
      } else {
        player.replace(item.file);
        player.play();
        setPreviewPlayingId(item.id);
      }
    } catch (e) {
      Alert.alert('Lỗi phát nhạc', 'Không phát được file nhạc chuông này.');
    }
  };

  const saveArtistName = async () => {
    const trimmed = tempArtistName.trim() || 'Tuyền Tuyền';
    setArtistName(trimmed);
    await AsyncStorage.setItem(STORAGE_KEYS.ARTIST_NAME, trimmed);
    setNameModalVisible(false);
  };

  const selectTheme = async (key) => {
    setThemeKey(key);
    await AsyncStorage.setItem(STORAGE_KEYS.THEME, key);
    setThemeModalVisible(false);
  };

  // Checklist helpers
  const toggleCheckItem = async (id) => {
    const next = checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c));
    setChecklist(next);
    await AsyncStorage.setItem(STORAGE_KEYS.CHECKLIST, JSON.stringify(next));
  };

  const addCheckItem = async () => {
    if (!newCheckItem.trim()) return;
    const next = [...checklist, { id: String(Date.now()), label: newCheckItem.trim(), done: false }];
    setChecklist(next);
    setNewCheckItem('');
    await AsyncStorage.setItem(STORAGE_KEYS.CHECKLIST, JSON.stringify(next));
  };

  const resetChecklist = async () => {
    const next = checklist.map((c) => ({ ...c, done: false }));
    setChecklist(next);
    await AsyncStorage.setItem(STORAGE_KEYS.CHECKLIST, JSON.stringify(next));
  };

  // Expense helpers
  const addExpense = async () => {
    if (!expTitle.trim() || !parseNum(expAmount)) return;
    const next = [
      {
        id: String(Date.now()),
        title: expTitle.trim(),
        amount: parseNum(expAmount),
        dateIso: new Date().toISOString(),
      },
      ...expenses,
    ];
    setExpenses(next);
    setExpTitle('');
    setExpAmount('');
    await AsyncStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(next));
  };

  const deleteExpense = async (id) => {
    const next = expenses.filter((e) => e.id !== id);
    setExpenses(next);
    await AsyncStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(next));
  };

  // Backup / Restore
  const handleExportBackup = async () => {
    const payload = JSON.stringify({ bookings, expenses, artistName, checklist });
    await Share.share({ message: payload });
  };

  const handleImportBackup = async () => {
    try {
      const parsed = JSON.parse(restoreText.trim());
      if (Array.isArray(parsed.bookings)) await persistBookings(parsed.bookings);
      if (Array.isArray(parsed.expenses)) {
        setExpenses(parsed.expenses);
        await AsyncStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(parsed.expenses));
      }
      if (parsed.artistName) {
        setArtistName(parsed.artistName);
        await AsyncStorage.setItem(STORAGE_KEYS.ARTIST_NAME, parsed.artistName);
      }
      setRestoreText('');
      setBackupModalVisible(false);
      Alert.alert('✅ Khôi phục thành công', 'Đã nạp lại toàn bộ danh sách khách và chi phí!');
    } catch (e) {
      Alert.alert('Lỗi dữ liệu', 'Đoạn mã sao lưu không hợp lệ, bạn kiểm tra lại nhé.');
    }
  };

  // Thống kê tháng hiện tại (tự reset sang tháng mới, không cộng dồn) & dữ liệu Biểu đồ
  const {
    currentMonthLabel,
    monthEarned,
    monthDoneCount,
    monthExpense,
    nextBooking,
    filteredBookings,
    monthlyBars,
    yearlyBars,
    selectedYearTotal,
  } = useMemo(() => {
    const now = new Date(nowTick);
    const curMonth = now.getMonth();
    const curYear = now.getFullYear();

    let earnedThisMonth = 0;
    let doneCountThisMonth = 0;
    const monthTotals = Array(12).fill(0);
    const yearMap = { [curYear]: 0 };

    bookings.forEach((b) => {
      if (!b.isDone) return;
      const amt = getBookingEarned(b);
      const d = new Date(b.dateIso);
      const y = d.getFullYear();
      const m = d.getMonth();

      if (y === curYear && m === curMonth) {
        earnedThisMonth += amt;
        doneCountThisMonth += 1;
      }
      if (y === chartYear) {
        monthTotals[m] += amt;
      }
      yearMap[y] = (yearMap[y] || 0) + amt;
    });

    const expThisMonth = expenses.reduce((sum, e) => {
      const d = new Date(e.dateIso);
      return d.getMonth() === curMonth && d.getFullYear() === curYear ? sum + (e.amount || 0) : sum;
    }, 0);

    const upcoming = bookings
      .filter((b) => !b.isDone && new Date(b.dateIso).getTime() > nowTick)
      .sort((a, b) => new Date(a.dateIso).getTime() - new Date(b.dateIso).getTime());

    const q = searchQuery.trim().toLowerCase();
    const list = bookings.filter((b) => {
      const d = new Date(b.dateIso);
      if (activeTab === 'today' && !isSameDay(d, now)) return false;
      if (activeTab === 'upcoming' && b.isDone) return false;
      if (activeTab === 'done' && !b.isDone) return false;
      if (!q) return true;
      return (
        (b.clientName || '').toLowerCase().includes(q) ||
        (b.clientPhone || '').toLowerCase().includes(q) ||
        (b.clientSocial || '').toLowerCase().includes(q)
      );
    });

    const maxM = Math.max(1, ...monthTotals);
    const mBars = monthTotals.map((val, idx) => ({
      label: `T${idx + 1}`,
      value: val,
      pct: Math.round((val / maxM) * 100),
      isCurrent: chartYear === curYear && idx === curMonth,
    }));

    const yearsSorted = Object.keys(yearMap)
      .map(Number)
      .sort((a, b) => a - b);
    const maxY = Math.max(1, ...yearsSorted.map((y) => yearMap[y]));
    const yBars = yearsSorted.map((y) => ({
      label: String(y),
      value: yearMap[y],
      pct: Math.round((yearMap[y] / maxY) * 100),
      isCurrent: y === curYear,
    }));

    return {
      currentMonthLabel: `Tháng ${curMonth + 1}/${curYear}`,
      monthEarned: earnedThisMonth,
      monthDoneCount: doneCountThisMonth,
      monthExpense: expThisMonth,
      nextBooking: upcoming[0] || null,
      filteredBookings: list,
      monthlyBars: mBars,
      yearlyBars: yBars,
      selectedYearTotal: monthTotals.reduce((a, b) => a + b, 0),
    };
  }, [bookings, expenses, nowTick, activeTab, searchQuery, chartYear]);

  const countdownLabel = useMemo(() => {
    if (!nextBooking) return 'Chưa có ca sắp tới 🌸';
    const diffMin = Math.max(
      1,
      Math.round((new Date(nextBooking.dateIso).getTime() - nowTick) / 60000)
    );
    const h = Math.floor(diffMin / 60);
    const m = diffMin % 60;
    const timeStr = h > 0 ? `${h} giờ ${m} phút` : `${m} phút`;
    return `⏳ Còn ${timeStr} nữa tới ca ${nextBooking.clientName}`;
  }, [nextBooking, nowTick]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          {/* Hero Header */}
          <View
            style={[
              styles.heroCard,
              { backgroundColor: theme.hero, borderColor: theme.heroBorder },
            ]}
          >
            <Animated.Text
              style={[
                styles.heroDecoLeft,
                { opacity: sparkleAnim1, transform: [{ translateY: floatAnim1 }] },
              ]}
            >
              🌸
            </Animated.Text>
            <Animated.Text
              style={[
                styles.heroDecoRight,
                { opacity: sparkleAnim2, transform: [{ translateY: floatAnim2 }] },
              ]}
            >
              🦋
            </Animated.Text>
            <Animated.Text
              style={[
                styles.heroDecoBottomLeft,
                { opacity: sparkleAnim2, transform: [{ translateY: floatAnim2 }] },
              ]}
            >
              ✨
            </Animated.Text>
            <Animated.Text
              style={[
                styles.heroDecoBottomRight,
                { opacity: sparkleAnim1, transform: [{ translateY: floatAnim1 }] },
              ]}
            >
              💖
            </Animated.Text>

            <View style={styles.heroTopRow}>
              <Text style={styles.studioBadge}>✨ MAKEUP STUDIO PLANNER ✨</Text>
              <TouchableOpacity
                style={styles.editNameBtn}
                onPress={() => {
                  setTempArtistName(artistName);
                  setNameModalVisible(true);
                }}
              >
                <Text style={styles.editNameText}>✏️ Đổi tên</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.greetingRow}>
              <Animated.Text
                style={[
                  styles.logoEmoji,
                  { transform: [{ scale: pulseAnim }, { translateY: floatAnim1 }] },
                ]}
              >
                💄
              </Animated.Text>
              <Text style={styles.greetingText}>Xin chào, {artistName}!</Text>
            </View>

            <View style={styles.countdownPill}>
              <Text style={styles.countdownText}>{countdownLabel}</Text>
            </View>

            <View style={styles.heroButtonsRow}>
              <TouchableOpacity
                style={styles.heroActionBtn}
                onPress={() => setRingtoneModalVisible(true)}
              >
                <Text style={[styles.heroActionText, { color: theme.primaryDark }]}>🎵 Chuông</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.heroActionBtn} onPress={handleTestNotification}>
                <Text style={[styles.heroActionText, { color: theme.primaryDark }]}>🔔 Test 5s</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.heroActionBtn}
                onPress={() => setChecklistModalVisible(true)}
              >
                <Text style={[styles.heroActionText, { color: theme.primaryDark }]}>🎒 Túi đồ</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.heroActionBtn}
                onPress={() => setThemeModalVisible(true)}
              >
                <Text style={[styles.heroActionText, { color: theme.primaryDark }]}>🎨 Màu</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.heroActionBtn}
                onPress={() => setBackupModalVisible(true)}
              >
                <Text style={[styles.heroActionText, { color: theme.primaryDark }]}>💾 Lưu</Text>
              </TouchableOpacity>
            </View>

            {testNotifIds.length > 0 && (
              <TouchableOpacity style={styles.stopTestBtn} onPress={() => stopTestAlarm(false)}>
                <Text style={styles.stopTestBtnText}>🔕 Tắt chuông Test ngay</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Thống kê Thu nhập tháng hiện tại (Tự reset sang tháng mới) + Nút Biểu đồ */}
          <View style={[styles.statsCard, { borderColor: theme.cardBorder }]}>
            <View style={styles.statsHeader}>
              <View>
                <Text style={[styles.statsTitle, { color: theme.primaryDark }]}>
                  💰 Thu nhập {currentMonthLabel}
                </Text>
                <Text style={styles.statsSubNote}>Tự reset về 0đ khi sang tháng mới</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <TouchableOpacity
                  style={styles.miniBtn}
                  onPress={() => setHideMoney(!hideMoney)}
                >
                  <Text style={styles.miniBtnText}>{hideMoney ? '👁️' : '🙈'}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.miniBtn}
                  onPress={() => setExpenseModalVisible(true)}
                >
                  <Text style={styles.miniBtnText}>+ Chi</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.miniBtn, { backgroundColor: theme.primary }]}
                  onPress={() => {
                    setChartYear(new Date().getFullYear());
                    setChartModalVisible(true);
                  }}
                >
                  <Text style={[styles.miniBtnText, { color: '#ffffff' }]}>📊 Biểu đồ</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.statsGrid}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Thực nhận ({monthDoneCount} đơn)</Text>
                <Text style={[styles.statVal, { color: theme.primaryDark }]}>
                  {hideMoney ? '******' : formatMoney(monthEarned)}
                </Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Chi phí tháng</Text>
                <Text style={[styles.statVal, { color: '#dc2626' }]}>
                  {hideMoney ? '******' : formatMoney(monthExpense)}
                </Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Lãi thực</Text>
                <Text style={[styles.statVal, { color: '#059669' }]}>
                  {hideMoney ? '******' : formatMoney(monthEarned - monthExpense)}
                </Text>
              </View>
            </View>
          </View>

          {/* Form thêm / sửa lịch */}
          <View style={[styles.card, { borderColor: theme.cardBorder }]}>
            <View style={styles.formHeaderRow}>
              <Text style={[styles.sectionTitle, { color: theme.primaryDark }]}>
                {editingId ? '✏️ Đang sửa lịch khách' : '✨ Thêm Lịch Khách Mới'}
              </Text>
              {editingId && (
                <TouchableOpacity onPress={resetForm}>
                  <Text style={{ color: '#ef4444', fontWeight: '700' }}>Hủy sửa</Text>
                </TouchableOpacity>
              )}
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
              {SERVICE_PRESETS.map((p) => (
                <TouchableOpacity
                  key={p.label}
                  style={[
                    styles.presetChip,
                    { borderColor: theme.cardBorder, backgroundColor: theme.softBg },
                  ]}
                  onPress={() => {
                    setNotes(p.note);
                    setPrice(p.price);
                  }}
                >
                  <Text style={[styles.presetChipText, { color: theme.primaryDark }]}>{p.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>👩 Tên khách hàng *</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.cardBorder, backgroundColor: theme.softBg }]}
              placeholder="VD: Chị Lan - Cô dâu"
              placeholderTextColor="#9ca3af"
              value={clientName}
              onChangeText={setClientName}
            />

            <View style={styles.twoColRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>📞 Số điện thoại</Text>
                <TextInput
                  style={[
                    styles.input,
                    { borderColor: theme.cardBorder, backgroundColor: theme.softBg },
                  ]}
                  placeholder="098xxxxxxx"
                  placeholderTextColor="#9ca3af"
                  keyboardType="phone-pad"
                  value={clientPhone}
                  onChangeText={setClientPhone}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>💬 Zalo / Facebook</Text>
                <TextInput
                  style={[
                    styles.input,
                    { borderColor: theme.cardBorder, backgroundColor: theme.softBg },
                  ]}
                  placeholder="FB Ngọc Anh..."
                  placeholderTextColor="#9ca3af"
                  value={clientSocial}
                  onChangeText={setClientSocial}
                />
              </View>
            </View>

            <Text style={styles.label}>📍 Địa chỉ đến làm</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.cardBorder, backgroundColor: theme.softBg }]}
              placeholder="VD: Số 12 Lê Lợi, Vinh"
              placeholderTextColor="#9ca3af"
              value={clientAddress}
              onChangeText={setClientAddress}
            />

            <View style={styles.twoColRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>💵 Giá gói (VNĐ)</Text>
                <TextInput
                  style={[
                    styles.input,
                    { borderColor: theme.cardBorder, backgroundColor: theme.softBg },
                  ]}
                  placeholder="500000"
                  placeholderTextColor="#9ca3af"
                  keyboardType="numeric"
                  value={price}
                  onChangeText={setPrice}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>💳 Đã cọc (VNĐ)</Text>
                <TextInput
                  style={[
                    styles.input,
                    { borderColor: theme.cardBorder, backgroundColor: theme.softBg },
                  ]}
                  placeholder="200000"
                  placeholderTextColor="#9ca3af"
                  keyboardType="numeric"
                  value={deposit}
                  onChangeText={setDeposit}
                />
              </View>
            </View>

            <Text style={styles.label}>✨ Tone da & Gu khách</Text>
            <View style={styles.tagsWrap}>
              {SKIN_STYLE_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <TouchableOpacity
                    key={tag}
                    style={[
                      styles.tagChip,
                      active && { backgroundColor: theme.primary, borderColor: theme.primary },
                    ]}
                    onPress={() =>
                      setSelectedTags((prev) =>
                        prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                      )
                    }
                  >
                    <Text style={[styles.tagChipText, active && { color: '#ffffff' }]}>{tag}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>📝 Ghi chú thêm</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.cardBorder, backgroundColor: theme.softBg }]}
              placeholder="VD: Thích mi tự nhiên, làm tóc búi thấp..."
              placeholderTextColor="#9ca3af"
              value={notes}
              onChangeText={setNotes}
            />

            <Text style={styles.label}>⏰ Ngày & Giờ hẹn</Text>
            <TouchableOpacity
              style={[styles.dateButton, { borderColor: theme.heroBorder }]}
              onPress={() => setShowIosPicker(!showIosPicker)}
            >
              <Text style={[styles.dateButtonText, { color: theme.primaryDark }]}>
                📅 {formatDateTime(appointmentDate.toISOString())}
              </Text>
            </TouchableOpacity>

            {showIosPicker && (
              <View style={styles.pickerWrapper}>
                <DateTimePicker
                  value={appointmentDate}
                  mode="datetime"
                  display="spinner"
                  themeVariant="light"
                  textColor="#111827"
                  onChange={(_, selected) => {
                    if (selected) setAppointmentDate(selected);
                  }}
                />
              </View>
            )}

            <Text style={styles.label}>🔔 Thời điểm réo chuông</Text>
            <View style={styles.offsetRow}>
              {ALARM_OFFSETS.map((o) => {
                const active = alarmOffsetMin === o.minutes;
                return (
                  <TouchableOpacity
                    key={o.minutes}
                    style={[
                      styles.offsetBtn,
                      active && { backgroundColor: theme.primary, borderColor: theme.primary },
                    ]}
                    onPress={() => setAlarmOffsetMin(o.minutes)}
                  >
                    <Text style={[styles.offsetBtnText, active && { color: '#ffffff' }]}>
                      {o.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: theme.primary }]}
              onPress={handleSaveBooking}
            >
              <Text style={styles.saveBtnText}>
                {editingId ? '💾 Lưu Thay Đổi' : '✨ Lưu Lịch & Đặt Chuông Lặp'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Thanh tìm kiếm & Tab lọc */}
          <TextInput
            style={[styles.searchInput, { borderColor: theme.cardBorder }]}
            placeholder="🔍 Tìm tên khách, SĐT, Zalo..."
            placeholderTextColor="#9ca3af"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />

          <View style={styles.tabsRow}>
            {[
              { id: 'today', label: 'Hôm nay' },
              { id: 'upcoming', label: 'Đang chờ' },
              { id: 'done', label: 'Thành công' },
              { id: 'all', label: 'Tất cả' },
            ].map((t) => {
              const active = activeTab === t.id;
              return (
                <TouchableOpacity
                  key={t.id}
                  style={[styles.tabBtn, active && { backgroundColor: theme.primary }]}
                  onPress={() => setActiveTab(t.id)}
                >
                  <Text style={[styles.tabText, active && { color: '#ffffff' }]}>{t.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {filteredBookings.length === 0 ? (
            <View style={[styles.emptyCard, { borderColor: theme.cardBorder }]}>
              <Text style={styles.emptyText}>Không có đơn hàng nào trong mục này 🌸</Text>
            </View>
          ) : (
            filteredBookings.map((item) => {
              const hasActiveAlarm = (item.notificationIds || []).length > 0 && !item.alarmDismissed;
              const remaining = Math.max(0, (item.price || 0) - (item.deposit || 0));
              const phoneVal = item.clientPhone || item.clientContact || '';

              return (
                <View
                  key={item.id}
                  style={[
                    styles.bookingCard,
                    {
                      borderLeftColor: item.isDone ? '#10b981' : theme.primary,
                      borderColor: theme.cardBorder,
                    },
                  ]}
                >
                  <View style={styles.bookingTop}>
                    <View style={styles.timeBadge}>
                      <Text style={[styles.timeBadgeText, { color: theme.primaryDark }]}>
                        ⏰ {formatDateTime(item.dateIso)}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      <TouchableOpacity
                        style={styles.editCardBtn}
                        onPress={() => startEditBooking(item)}
                      >
                        <Text style={styles.editCardText}>Sửa</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.deleteBtn}
                        onPress={() => handleDeleteBooking(item)}
                      >
                        <Text style={styles.deleteText}>Xóa</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <Text style={styles.bookingName}>
                    {item.isDone ? '✅ ' : '👩 '}
                    {item.clientName}
                  </Text>

                  {!!item.tags?.length && (
                    <Text style={styles.bookingTags}>✨ {item.tags.join(' • ')}</Text>
                  )}
                  {!!phoneVal && <Text style={styles.bookingDetail}>📞 {phoneVal}</Text>}
                  {!!item.clientAddress && (
                    <Text style={styles.bookingDetail}>📍 {item.clientAddress}</Text>
                  )}
                  {!!item.clientSocial && (
                    <Text style={styles.bookingSocial}>💬 Zalo/FB: {item.clientSocial}</Text>
                  )}
                  {!!item.notes && <Text style={styles.bookingDetail}>💎 {item.notes}</Text>}

                  {item.isDone ? (
                    <View style={styles.doneBanner}>
                      <Text style={styles.doneBannerText}>
                        🎉 Thành công • Thực nhận: {formatMoney(getBookingEarned(item))}
                      </Text>
                    </View>
                  ) : (
                    (item.price > 0 || item.deposit > 0) && (
                      <Text style={styles.moneyLine}>
                        💵 Giá: {formatMoney(item.price)} • Cọc: {formatMoney(item.deposit)} • Còn
                        thu: {formatMoney(remaining)}
                      </Text>
                    )
                  )}

                  <View style={styles.quickActionRow}>
                    {!!phoneVal && (
                      <TouchableOpacity
                        style={styles.quickBtn}
                        onPress={() => Linking.openURL(`tel:${phoneVal.replace(/[^\d+]/g, '')}`)}
                      >
                        <Text style={styles.quickBtnText}>📞 Gọi</Text>
                      </TouchableOpacity>
                    )}
                    {!!item.clientAddress && (
                      <TouchableOpacity
                        style={styles.quickBtn}
                        onPress={() =>
                          Linking.openURL(
                            `https://maps.apple.com/?q=${encodeURIComponent(item.clientAddress)}`
                          )
                        }
                      >
                        <Text style={styles.quickBtnText}>🗺️ Đường đi</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={styles.quickBtn}
                      onPress={() => handleShareReminder(item)}
                    >
                      <Text style={styles.quickBtnText}>💬 Nhắc khách</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.successOrderBtn,
                        item.isDone && { backgroundColor: '#d1fae5', borderColor: '#10b981' },
                      ]}
                      onPress={() => openCompleteModal(item)}
                    >
                      <Text
                        style={[
                          styles.successOrderText,
                          item.isDone && { color: '#065f46' },
                        ]}
                      >
                        {item.isDone ? '✏️ Sửa tiền nhận' : '✅ Thành công'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {hasActiveAlarm && !item.isDone && (
                    <TouchableOpacity
                      style={styles.dismissAlarmBtn}
                      onPress={() => dismissBookingAlarm(item.id, false)}
                    >
                      <Text style={styles.dismissAlarmText}>🔕 Tắt chuông báo đang chờ</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Modal Xác nhận Thành công + Nhập tiền thực nhận */}
      <Modal visible={completeModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={[styles.modalTitle, { color: '#059669' }]}>✅ Xác nhận đơn thành công</Text>
            <Text style={{ color: '#4b5563', marginBottom: 10, fontSize: 14 }}>
              Khách: <Text style={{ fontWeight: '800' }}>{completingBooking?.clientName}</Text>
            </Text>
            <Text style={styles.label}>💵 Số tiền thực tế nhận được (VNĐ)</Text>
            <TextInput
              style={[styles.input, { fontSize: 18, fontWeight: '800', color: '#059669' }]}
              keyboardType="numeric"
              placeholder="VD: 500000"
              placeholderTextColor="#9ca3af"
              value={receivedInput}
              onChangeText={setReceivedInput}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setCompleteModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirmBtn, { backgroundColor: '#059669' }]}
                onPress={confirmCompleteOrder}
              >
                <Text style={styles.modalConfirmText}>Xác nhận</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Biểu đồ Thu nhập Hàng tháng & Hàng năm */}
      <Modal visible={chartModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxHeight: '88%' }]}>
            <Text style={[styles.modalTitle, { color: theme.primaryDark }]}>
              📊 Biểu đồ Thu nhập
            </Text>

            <View style={styles.chartSwitchRow}>
              <TouchableOpacity
                style={[
                  styles.chartSwitchBtn,
                  chartMode === 'month' && { backgroundColor: theme.primary },
                ]}
                onPress={() => setChartMode('month')}
              >
                <Text
                  style={[
                    styles.chartSwitchText,
                    chartMode === 'month' && { color: '#ffffff' },
                  ]}
                >
                  Hàng tháng (T1–T12)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.chartSwitchBtn,
                  chartMode === 'year' && { backgroundColor: theme.primary },
                ]}
                onPress={() => setChartMode('year')}
              >
                <Text
                  style={[
                    styles.chartSwitchText,
                    chartMode === 'year' && { color: '#ffffff' },
                  ]}
                >
                  Hàng năm
                </Text>
              </TouchableOpacity>
            </View>

            {chartMode === 'month' ? (
              <View>
                <View style={styles.yearPickerRow}>
                  <TouchableOpacity
                    style={styles.yearArrowBtn}
                    onPress={() => setChartYear((y) => y - 1)}
                  >
                    <Text style={styles.yearArrowText}>◀</Text>
                  </TouchableOpacity>
                  <Text style={styles.yearTitle}>
                    Năm {chartYear} • Tổng: {formatMoney(selectedYearTotal)}
                  </Text>
                  <TouchableOpacity
                    style={styles.yearArrowBtn}
                    onPress={() => setChartYear((y) => y + 1)}
                  >
                    <Text style={styles.yearArrowText}>▶</Text>
                  </TouchableOpacity>
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.barChartArea}>
                    {monthlyBars.map((bar) => (
                      <View key={bar.label} style={styles.barCol}>
                        <Text style={styles.barValueLabel}>
                          {bar.value > 0 ? formatShortMoney(bar.value) : ''}
                        </Text>
                        <View style={styles.barTrack}>
                          <View
                            style={[
                              styles.barFill,
                              {
                                height: `${Math.max(bar.value > 0 ? 8 : 0, bar.pct)}%`,
                                backgroundColor: bar.isCurrent ? theme.primary : '#f472b6',
                              },
                            ]}
                          />
                        </View>
                        <Text
                          style={[
                            styles.barAxisLabel,
                            bar.isCurrent && { color: theme.primaryDark, fontWeight: '800' },
                          ]}
                        >
                          {bar.label}
                        </Text>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={[styles.barChartArea, { minWidth: 280 }]}>
                  {yearlyBars.map((bar) => (
                    <View key={bar.label} style={[styles.barCol, { width: 64 }]}>
                      <Text style={styles.barValueLabel}>
                        {bar.value > 0 ? formatShortMoney(bar.value) : '0'}
                      </Text>
                      <View style={[styles.barTrack, { width: 32 }]}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              height: `${Math.max(bar.value > 0 ? 10 : 0, bar.pct)}%`,
                              backgroundColor: bar.isCurrent ? theme.primary : '#a78bfa',
                            },
                          ]}
                        />
                      </View>
                      <Text
                        style={[
                          styles.barAxisLabel,
                          bar.isCurrent && { color: theme.primaryDark, fontWeight: '800' },
                        ]}
                      >
                        {bar.label}
                      </Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            )}

            <TouchableOpacity
              style={[styles.modalFullBtn, { backgroundColor: theme.primary, marginTop: 14 }]}
              onPress={() => setChartModalVisible(false)}
            >
              <Text style={styles.modalConfirmText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Đổi tên */}
      <Modal visible={nameModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={[styles.modalTitle, { color: theme.primaryDark }]}>✏️ Đổi tên hiển thị</Text>
            <TextInput
              style={styles.input}
              value={tempArtistName}
              onChangeText={setTempArtistName}
              placeholder="Nhập tên của bạn..."
              placeholderTextColor="#9ca3af"
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setNameModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirmBtn, { backgroundColor: theme.primary }]}
                onPress={saveArtistName}
              >
                <Text style={styles.modalConfirmText}>Lưu tên</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Nhạc chuông */}
      <Modal visible={ringtoneModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxHeight: '80%' }]}>
            <Text style={[styles.modalTitle, { color: theme.primaryDark }]}>
              🎵 Chọn Nhạc Chuông Báo Thức
            </Text>
            <ScrollView style={{ marginVertical: 10 }}>
              {RINGTONES.map((tone) => {
                const isSelected = selectedRingtone === tone.id;
                const isPlaying = previewPlayingId === tone.id;
                return (
                  <View key={tone.id} style={styles.toneRow}>
                    <TouchableOpacity
                      style={styles.toneSelectArea}
                      onPress={() => handleSelectRingtone(tone.id)}
                    >
                      <Text style={styles.checkbox}>{isSelected ? '☑️' : '⬜'}</Text>
                      <Text
                        style={[
                          styles.toneLabel,
                          isSelected && { color: theme.primaryDark, fontWeight: '800' },
                        ]}
                      >
                        {tone.label}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.previewBtn}
                      onPress={() => handlePreviewTone(tone)}
                    >
                      <Text style={[styles.previewBtnText, { color: theme.primaryDark }]}>
                        {isPlaying ? '⏹️ Dừng' : '▶️ Nghe'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </ScrollView>
            <TouchableOpacity
              style={[styles.modalFullBtn, { backgroundColor: theme.primary }]}
              onPress={() => {
                try {
                  player.pause();
                } catch (_) {}
                setPreviewPlayingId(null);
                setRingtoneModalVisible(false);
              }}
            >
              <Text style={styles.modalConfirmText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Đổi màu chủ đề */}
      <Modal visible={themeModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={[styles.modalTitle, { color: theme.primaryDark }]}>🎨 Chọn Tông Màu App</Text>
            {Object.entries(THEMES).map(([key, t]) => (
              <TouchableOpacity
                key={key}
                style={[styles.themeRow, themeKey === key && { borderColor: t.primary, borderWidth: 2 }]}
                onPress={() => selectTheme(key)}
              >
                <View style={[styles.themeDot, { backgroundColor: t.hero }]} />
                <Text style={styles.themeName}>{t.name}</Text>
                {themeKey === key && <Text>✅</Text>}
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.modalFullCancelBtn, { marginTop: 10 }]}
              onPress={() => setThemeModalVisible(false)}
            >
              <Text style={styles.modalCancelText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Túi đồ nghề */}
      <Modal visible={checklistModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxHeight: '82%' }]}>
            <View style={styles.formHeaderRow}>
              <Text style={[styles.modalTitle, { color: theme.primaryDark }]}>🎒 Túi Đồ Nghề</Text>
              <TouchableOpacity onPress={resetChecklist}>
                <Text style={{ color: theme.primaryDark, fontWeight: '700' }}>Bỏ tích hết</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 320, marginVertical: 8 }}>
              {checklist.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={styles.checkRow}
                  onPress={() => toggleCheckItem(c.id)}
                >
                  <Text style={{ fontSize: 18 }}>{c.done ? '☑️' : '⬜'}</Text>
                  <Text style={[styles.checkText, c.done && styles.checkTextDone]}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Thêm món đồ..."
                placeholderTextColor="#9ca3af"
                value={newCheckItem}
                onChangeText={setNewCheckItem}
              />
              <TouchableOpacity
                style={[styles.addMiniBtn, { backgroundColor: theme.primary }]}
                onPress={addCheckItem}
              >
                <Text style={{ color: '#fff', fontWeight: '800' }}>Thêm</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.modalFullBtn, { backgroundColor: theme.primary }]}
              onPress={() => setChecklistModalVisible(false)}
            >
              <Text style={styles.modalConfirmText}>Xong</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Chi phí tháng */}
      <Modal visible={expenseModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxHeight: '82%' }]}>
            <Text style={[styles.modalTitle, { color: theme.primaryDark }]}>
              🧾 Chi phí đồ nghề / Xăng xe
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
              <TextInput
                style={[styles.input, { flex: 1.4 }]}
                placeholder="VD: Mua mi giả..."
                placeholderTextColor="#9ca3af"
                value={expTitle}
                onChangeText={setExpTitle}
              />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Số tiền"
                placeholderTextColor="#9ca3af"
                keyboardType="numeric"
                value={expAmount}
                onChangeText={setExpAmount}
              />
              <TouchableOpacity
                style={[styles.addMiniBtn, { backgroundColor: theme.primary }]}
                onPress={addExpense}
              >
                <Text style={{ color: '#fff', fontWeight: '800' }}>+</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 260, marginBottom: 12 }}>
              {expenses.map((e) => (
                <View key={e.id} style={styles.expRow}>
                  <Text style={{ flex: 1, color: '#111827', fontWeight: '600' }}>{e.title}</Text>
                  <Text style={{ color: '#dc2626', fontWeight: '700', marginRight: 10 }}>
                    -{formatMoney(e.amount)}
                  </Text>
                  <TouchableOpacity onPress={() => deleteExpense(e.id)}>
                    <Text style={{ color: '#9ca3af' }}>✖</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
            <TouchableOpacity
              style={[styles.modalFullBtn, { backgroundColor: theme.primary }]}
              onPress={() => setExpenseModalVisible(false)}
            >
              <Text style={styles.modalConfirmText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Sao lưu / Khôi phục */}
      <Modal visible={backupModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={[styles.modalTitle, { color: theme.primaryDark }]}>
              💾 Sao lưu & Khôi phục
            </Text>
            <TouchableOpacity
              style={[styles.modalFullBtn, { backgroundColor: theme.primary, marginBottom: 14 }]}
              onPress={handleExportBackup}
            >
              <Text style={styles.modalConfirmText}>📤 Xuất & Gửi bản sao lưu</Text>
            </TouchableOpacity>
            <Text style={styles.label}>Dán mã sao lưu cũ vào đây để khôi phục:</Text>
            <TextInput
              style={[styles.input, { height: 80, textAlignVertical: 'top', marginBottom: 10 }]}
              multiline
              placeholder='{"bookings":[...]}'
              placeholderTextColor="#9ca3af"
              value={restoreText}
              onChangeText={setRestoreText}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setBackupModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Đóng</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirmBtn, { backgroundColor: '#059669' }]}
                onPress={handleImportBackup}
              >
                <Text style={styles.modalConfirmText}>📥 Khôi phục</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { padding: 14, paddingBottom: 44 },
  heroCard: {
    borderRadius: 24,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
    position: 'relative',
    overflow: 'hidden',
  },
  heroDecoLeft: { position: 'absolute', top: 8, left: 10, fontSize: 19 },
  heroDecoRight: { position: 'absolute', top: 8, right: 10, fontSize: 19 },
  heroDecoBottomLeft: { position: 'absolute', bottom: 8, left: 10, fontSize: 15 },
  heroDecoBottomRight: { position: 'absolute', bottom: 8, right: 10, fontSize: 15 },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  studioBadge: { fontSize: 11, fontWeight: '800', color: '#fce7f3', letterSpacing: 1 },
  editNameBtn: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  editNameText: { fontSize: 12, fontWeight: '700', color: '#ffffff' },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 8,
  },
  logoEmoji: { fontSize: 32 },
  greetingText: { fontSize: 22, fontWeight: '800', fontStyle: 'italic', color: '#ffffff' },
  countdownPill: {
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    marginTop: 8,
    marginBottom: 12,
  },
  countdownText: { color: '#ffffff', fontSize: 12.5, fontWeight: '700' },
  heroButtonsRow: { flexDirection: 'row', gap: 6 },
  heroActionBtn: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
  },
  heroActionText: { fontWeight: '800', fontSize: 11 },
  stopTestBtn: {
    marginTop: 10,
    backgroundColor: '#fee2e2',
    borderWidth: 1.5,
    borderColor: '#fca5a5',
    paddingVertical: 9,
    borderRadius: 14,
    alignItems: 'center',
  },
  stopTestBtnText: { color: '#b91c1c', fontWeight: '800', fontSize: 13 },
  statsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1.2,
  },
  statsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  statsTitle: { fontSize: 14.5, fontWeight: '800' },
  statsSubNote: { fontSize: 10.5, color: '#9ca3af', marginTop: 1 },
  miniBtn: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
  },
  miniBtnText: { fontSize: 11.5, fontWeight: '700', color: '#374151' },
  statsGrid: { flexDirection: 'row', gap: 8 },
  statBox: {
    flex: 1,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 8,
    alignItems: 'center',
  },
  statLabel: { fontSize: 10.5, color: '#6b7280', fontWeight: '600', textAlign: 'center' },
  statVal: { fontSize: 13, fontWeight: '800', color: '#111827', marginTop: 2 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 22,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1.2,
  },
  formHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  presetChip: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    marginRight: 8,
  },
  presetChipText: { fontSize: 12.5, fontWeight: '700' },
  label: { fontSize: 12.5, fontWeight: '700', color: '#4b5563', marginBottom: 4, marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14.5,
    color: '#111827',
  },
  twoColRow: { flexDirection: 'row', gap: 8 },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  tagChip: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#f9fafb',
  },
  tagChipText: { fontSize: 12, fontWeight: '600', color: '#374151' },
  dateButton: {
    backgroundColor: '#fdf2f8',
    borderWidth: 1.2,
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
  },
  dateButtonText: { fontSize: 15, fontWeight: '800' },
  pickerWrapper: { backgroundColor: '#ffffff', borderRadius: 14, marginTop: 8, overflow: 'hidden' },
  offsetRow: { flexDirection: 'row', gap: 8 },
  offsetBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  offsetBtnText: { fontSize: 12.5, fontWeight: '700', color: '#374151' },
  saveBtn: { borderRadius: 16, paddingVertical: 14, alignItems: 'center', marginTop: 16 },
  saveBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 15 },
  searchInput: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
    marginBottom: 10,
  },
  tabsRow: { flexDirection: 'row', gap: 6, marginBottom: 12 },
  tabBtn: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
  },
  tabText: { fontSize: 12.5, fontWeight: '700', color: '#4b5563' },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
  },
  emptyText: { color: '#6b7280', fontSize: 14 },
  bookingCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    borderLeftWidth: 5,
    borderWidth: 1,
  },
  bookingTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timeBadge: {
    backgroundColor: '#fdf2f8',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  timeBadgeText: { fontSize: 12.5, fontWeight: '800' },
  editCardBtn: {
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  editCardText: { fontSize: 12, color: '#0369a1', fontWeight: '700' },
  deleteBtn: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  deleteText: { fontSize: 12, color: '#dc2626', fontWeight: '700' },
  bookingName: { fontSize: 16.5, fontWeight: '800', color: '#111827', marginTop: 8 },
  bookingTags: { fontSize: 12.5, color: '#db2777', fontWeight: '700', marginTop: 3 },
  bookingDetail: { fontSize: 13, color: '#4b5563', marginTop: 3 },
  bookingSocial: { fontSize: 13, color: '#2563eb', fontWeight: '700', marginTop: 3 },
  moneyLine: { fontSize: 12.5, color: '#b45309', fontWeight: '700', marginTop: 6 },
  doneBanner: {
    marginTop: 8,
    backgroundColor: '#ecfdf5',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  doneBannerText: { color: '#047857', fontWeight: '800', fontSize: 13 },
  quickActionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  quickBtn: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  quickBtnText: { fontSize: 12, fontWeight: '700', color: '#374151' },
  successOrderBtn: {
    backgroundColor: '#059669',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#059669',
  },
  successOrderText: { fontSize: 12, fontWeight: '800', color: '#ffffff' },
  dismissAlarmBtn: {
    marginTop: 10,
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#fca5a5',
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
  },
  dismissAlarmText: { color: '#b91c1c', fontWeight: '800', fontSize: 13 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: { backgroundColor: '#ffffff', borderRadius: 22, padding: 18 },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 10 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  modalCancelBtn: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCancelText: { color: '#374151', fontWeight: '700', fontSize: 15 },
  modalConfirmBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalFullBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  modalFullCancelBtn: {
    width: '100%',
    backgroundColor: '#f3f4f6',
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  modalConfirmText: { color: '#ffffff', fontWeight: '800', fontSize: 15 },
  chartSwitchRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  chartSwitchBtn: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    paddingVertical: 9,
    borderRadius: 12,
    alignItems: 'center',
  },
  chartSwitchText: { fontSize: 13, fontWeight: '700', color: '#374151' },
  yearPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    backgroundColor: '#f9fafb',
    padding: 8,
    borderRadius: 12,
  },
  yearArrowBtn: { paddingHorizontal: 12, paddingVertical: 4 },
  yearArrowText: { fontSize: 16, fontWeight: '800', color: '#374151' },
  yearTitle: { fontSize: 13.5, fontWeight: '800', color: '#111827' },
  barChartArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 195,
    paddingTop: 22,
    paddingBottom: 6,
    paddingHorizontal: 4,
    gap: 8,
  },
  barCol: { alignItems: 'center', width: 34, height: '100%', justifyContent: 'flex-end' },
  barValueLabel: { fontSize: 9.5, fontWeight: '700', color: '#4b5563', marginBottom: 4 },
  barTrack: {
    width: 20,
    height: 130,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: { width: '100%', borderRadius: 8 },
  barAxisLabel: { fontSize: 11, fontWeight: '600', color: '#6b7280', marginTop: 6 },
  toneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  toneSelectArea: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10 },
  checkbox: { fontSize: 18 },
  toneLabel: { fontSize: 15, color: '#374151', fontWeight: '600' },
  previewBtn: { backgroundColor: '#fce7f3', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  previewBtnText: { fontWeight: '700', fontSize: 13 },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 8,
    gap: 10,
  },
  themeDot: { width: 22, height: 22, borderRadius: 11 },
  themeName: { flex: 1, fontSize: 15, fontWeight: '700', color: '#111827' },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  checkText: { fontSize: 14.5, color: '#111827', fontWeight: '600', flex: 1 },
  checkTextDone: { textDecorationLine: 'line-through', color: '#9ca3af' },
  addMiniBtn: { paddingHorizontal: 14, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  expRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
});
