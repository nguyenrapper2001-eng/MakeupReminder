import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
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
};

const ALARM_CATEGORY_ID = 'ALARM_CATEGORY';
const REPEAT_ALARM_COUNT = 10;
const REPEAT_INTERVAL_SEC = 32;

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

export default function App() {
  const [artistName, setArtistName] = useState('Tuyền Tuyền');
  const [bookings, setBookings] = useState([]);
  const [selectedRingtone, setSelectedRingtone] = useState('NHAC1.wav');

  // Form states
  const [clientName, setClientName] = useState('');
  const [clientContact, setClientContact] = useState('');
  const [notes, setNotes] = useState('');
  const [appointmentDate, setAppointmentDate] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() + 3, 0, 0, 0);
    return d;
  });
  const [showIosPicker, setShowIosPicker] = useState(false);

  // Modals
  const [nameModalVisible, setNameModalVisible] = useState(false);
  const [tempArtistName, setTempArtistName] = useState('');
  const [ringtoneModalVisible, setRingtoneModalVisible] = useState(false);
  const [previewPlayingId, setPreviewPlayingId] = useState(null);

  // Test alarm state
  const [testNotifIds, setTestNotifIds] = useState([]);

  // Audio player for preview
  const player = useAudioPlayer(null);

  // Animations
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const sparkleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.12,
          duration: 950,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 950,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(sparkleAnim, {
          toValue: 1,
          duration: 1300,
          useNativeDriver: true,
        }),
        Animated.timing(sparkleAnim, {
          toValue: 0.25,
          duration: 1300,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [pulseAnim, sparkleAnim]);

  useEffect(() => {
    const init = async () => {
      try {
        await setAudioModeAsync({ playsInSilentMode: true });
      } catch (e) {
        console.log('Audio mode error:', e);
      }

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync({
          ios: {
            allowAlert: true,
            allowSound: true,
            allowBadge: true,
          },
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
          options: {
            opensAppToForeground: false,
            isDestructive: true,
          },
        },
      ]);

      try {
        const [savedBookings, savedName, savedTone] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.BOOKINGS),
          AsyncStorage.getItem(STORAGE_KEYS.ARTIST_NAME),
          AsyncStorage.getItem(STORAGE_KEYS.RINGTONE),
        ]);
        if (savedBookings) setBookings(JSON.parse(savedBookings));
        if (savedName) setArtistName(savedName);
        if (savedTone) setSelectedRingtone(savedTone);
      } catch (e) {
        console.log('Load storage error:', e);
      }
    };

    init();

    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response?.notification?.request?.content?.data;
      if (data?.isTestAlarm) {
        stopTestAlarm(true);
      } else if (data?.bookingId) {
        dismissBookingAlarm(data.bookingId, true);
      }
    });

    return () => {
      responseSub.remove();
    };
  }, []);

  const persistBookings = async (nextBookings) => {
    setBookings(nextBookings);
    await AsyncStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(nextBookings));
  };

  const cancelNotificationIds = async (ids = []) => {
    for (const id of ids) {
      try {
        await Notifications.cancelScheduledNotificationAsync(id);
      } catch (_) {}
    }
  };

  const scheduleBookingAlarm = async (booking, ringtoneFile) => {
    const now = Date.now();
    const apptMs = new Date(booking.dateIso).getTime();
    const scheduledIds = [];

    const twoHoursMs = apptMs - 2 * 60 * 60 * 1000;
    if (twoHoursMs > now + 10000) {
      const id2h = await Notifications.scheduleNotificationAsync({
        content: {
          title: `💄 Sắp đến giờ Makeup (còn 2 tiếng)`,
          body: `Khách: ${booking.clientName} • ${formatDateTime(booking.dateIso)}${
            booking.clientContact ? `\n📍 ${booking.clientContact}` : ''
          }`,
          sound: ringtoneFile,
          categoryIdentifier: ALARM_CATEGORY_ID,
          interruptionLevel: 'timeSensitive',
          data: { bookingId: booking.id, stage: '2h' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(twoHoursMs),
        },
      });
      scheduledIds.push(id2h);
    }

    const thirtyMinMs = apptMs - 30 * 60 * 1000;
    const alarmStartMs = thirtyMinMs > now + 5000 ? thirtyMinMs : apptMs > now + 5000 ? now + 5000 : null;

    if (alarmStartMs) {
      for (let i = 0; i < REPEAT_ALARM_COUNT; i++) {
        const triggerMs = alarmStartMs + i * REPEAT_INTERVAL_SEC * 1000;
        const idRepeat = await Notifications.scheduleNotificationAsync({
          content: {
            title: `⏰ DẬY ĐI MAKEUP NÀO! (Lần ${i + 1}/${REPEAT_ALARM_COUNT})`,
            body: `Khách: ${booking.clientName} lúc ${formatDateTime(booking.dateIso)}${
              booking.notes ? `\n📝 ${booking.notes}` : ''
            }\n👉 Bấm vào để TẮT chuông báo!`,
            sound: ringtoneFile,
            categoryIdentifier: ALARM_CATEGORY_ID,
            interruptionLevel: 'timeSensitive',
            data: { bookingId: booking.id, stage: '30m', burstIndex: i + 1 },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: new Date(triggerMs),
          },
        });
        scheduledIds.push(idRepeat);
      }
    }

    return scheduledIds;
  };

  const dismissBookingAlarm = async (bookingId, silent = false) => {
    setBookings((prev) => {
      const target = prev.find((b) => b.id === bookingId);
      if (target?.notificationIds?.length) {
        cancelNotificationIds(target.notificationIds);
      }
      const next = prev.map((b) =>
        b.id === bookingId ? { ...b, notificationIds: [], alarmDismissed: true } : b
      );
      AsyncStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(next));
      if (!silent && target) {
        Alert.alert('🔕 Đã tắt chuông', `Đã tắt toàn bộ chuông lặp lại cho khách ${target.clientName}.`);
      }
      return next;
    });
  };

  const handleAddBooking = async () => {
    if (!clientName.trim()) {
      Alert.alert('Thiếu thông tin', 'Bạn nhập tên khách hàng trước nhé!');
      return;
    }

    const now = Date.now();
    if (appointmentDate.getTime() <= now + 10000) {
      Alert.alert('Giờ hẹn không hợp lệ', 'Vui lòng chọn thời gian ở tương lai.');
      return;
    }

    const newBooking = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      clientName: clientName.trim(),
      clientContact: clientContact.trim(),
      notes: notes.trim(),
      dateIso: appointmentDate.toISOString(),
      notificationIds: [],
      alarmDismissed: false,
    };

    const notificationIds = await scheduleBookingAlarm(newBooking, selectedRingtone);
    newBooking.notificationIds = notificationIds;

    const next = [newBooking, ...bookings].sort(
      (a, b) => new Date(a.dateIso).getTime() - new Date(b.dateIso).getTime()
    );
    await persistBookings(next);

    setClientName('');
    setClientContact('');
    setNotes('');
    setShowIosPicker(false);

    Alert.alert(
      '✅ Đã lưu lịch hẹn',
      `App sẽ nhắc trước 2 tiếng và réo liên tục ${REPEAT_ALARM_COUNT} hồi trước 30 phút cho đến khi bạn bấm tắt!`
    );
  };

  const handleDeleteBooking = (booking) => {
    Alert.alert('Xóa lịch hẹn?', `Xóa lịch của khách ${booking.clientName}?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          await cancelNotificationIds(booking.notificationIds || []);
          const next = bookings.filter((b) => b.id !== booking.id);
          await persistBookings(next);
        },
      },
    ]);
  };

  const handleTestNotification = async () => {
    await cancelNotificationIds(testNotifIds);
    const ids = [];
    const baseMs = Date.now();

    for (let i = 0; i < 3; i++) {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: `🔔 Test Chuông Báo Lặp (${i + 1}/3)`,
          body: 'Chuông sẽ réo liên tục đến khi bạn bấm Tắt chuông!',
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
      'Hãy khóa màn hình iPhone ngay! Chuông sẽ réo 3 lần liên tiếp cho đến khi bạn bấm tắt.'
    );
  };

  const stopTestAlarm = async (silent = false) => {
    setTestNotifIds((prev) => {
      if (prev.length) cancelNotificationIds(prev);
      return [];
    });
    if (!silent) {
      Alert.alert('🔕 Đã tắt Test', 'Đã hủy các hồi chuông Test còn lại.');
    }
  };

  const handleSelectRingtone = async (toneId) => {
    setSelectedRingtone(toneId);
    await AsyncStorage.setItem(STORAGE_KEYS.RINGTONE, toneId);

    const updated = [];
    for (const b of bookings) {
      if (!b.alarmDismissed && new Date(b.dateIso).getTime() > Date.now()) {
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

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          {/* Header */}
          <View style={styles.headerCard}>
            <View style={styles.headerTopRow}>
              <Animated.Text style={[styles.sparkle, { opacity: sparkleAnim }]}>✨</Animated.Text>
              <Animated.Text style={[styles.logoEmoji, { transform: [{ scale: pulseAnim }] }]}>
                💄
              </Animated.Text>
              <Animated.Text style={[styles.sparkle, { opacity: sparkleAnim }]}>✨</Animated.Text>
            </View>

            <View style={styles.greetingRow}>
              <Text style={styles.greetingText}>Xin chào, {artistName}!</Text>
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
            <Text style={styles.subTitle}>Lịch Makeup & Báo Thức Offline</Text>

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.ringtoneBtn}
                onPress={() => setRingtoneModalVisible(true)}
              >
                <Text style={styles.ringtoneBtnText}>🎵 Nhạc chuông</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.testBtn} onPress={handleTestNotification}>
                <Text style={styles.testBtnText}>🔔 Test 5s</Text>
              </TouchableOpacity>
            </View>

            {testNotifIds.length > 0 && (
              <TouchableOpacity style={styles.stopTestBtn} onPress={() => stopTestAlarm(false)}>
                <Text style={styles.stopTestBtnText}>🔕 Tắt chuông Test ngay</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Form thêm lịch */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>➕ Thêm Lịch Khách Mới</Text>

            <Text style={styles.label}>Tên khách hàng *</Text>
            <TextInput
              style={styles.input}
              placeholder="VD: Chị Lan - Cô dâu"
              placeholderTextColor="#9ca3af"
              value={clientName}
              onChangeText={setClientName}
            />

            <Text style={styles.label}>SĐT / Địa chỉ</Text>
            <TextInput
              style={styles.input}
              placeholder="VD: 098xxx - P. Hưng Dũng"
              placeholderTextColor="#9ca3af"
              value={clientContact}
              onChangeText={setClientContact}
            />

            <Text style={styles.label}>Ghi chú dịch vụ / Cọc tiền</Text>
            <TextInput
              style={[styles.input, { height: 70, textAlignVertical: 'top' }]}
              placeholder="VD: Makeup tiệc tối, đã cọc 500k"
              placeholderTextColor="#9ca3af"
              multiline
              value={notes}
              onChangeText={setNotes}
            />

            <Text style={styles.label}>Ngày & Giờ hẹn</Text>
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => setShowIosPicker(!showIosPicker)}
            >
              <Text style={styles.dateButtonText}>📅 {formatDateTime(appointmentDate.toISOString())}</Text>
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

            <TouchableOpacity style={styles.saveBtn} onPress={handleAddBooking}>
              <Text style={styles.saveBtnText}>💾 Lưu Lịch & Đặt Báo Thức Lặp</Text>
            </TouchableOpacity>
          </View>

          {/* Danh sách lịch */}
          <View style={styles.listHeader}>
            <Text style={styles.sectionTitle}>📋 Lịch Sắp Tới ({bookings.length})</Text>
          </View>

          {bookings.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>Chưa có lịch nào. Thêm khách mới ở trên nhé!</Text>
            </View>
          ) : (
            bookings.map((item) => {
              const hasActiveAlarm = (item.notificationIds || []).length > 0 && !item.alarmDismissed;
              return (
                <View key={item.id} style={styles.bookingCard}>
                  <View style={styles.bookingTop}>
                    <Text style={styles.bookingName}>👩 {item.clientName}</Text>
                    <TouchableOpacity onPress={() => handleDeleteBooking(item)}>
                      <Text style={styles.deleteText}>🗑️ Xóa</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.bookingTime}>⏰ {formatDateTime(item.dateIso)}</Text>
                  {!!item.clientContact && (
                    <Text style={styles.bookingDetail}>📍 {item.clientContact}</Text>
                  )}
                  {!!item.notes && <Text style={styles.bookingDetail}>📝 {item.notes}</Text>}

                  <View style={styles.bookingFooter}>
                    {hasActiveAlarm ? (
                      <TouchableOpacity
                        style={styles.dismissAlarmBtn}
                        onPress={() => dismissBookingAlarm(item.id, false)}
                      >
                        <Text style={styles.dismissAlarmText}>🔕 Tắt chuông báo</Text>
                      </TouchableOpacity>
                    ) : (
                      <Text style={styles.dismissedBadge}>✅ Đã tắt chuông</Text>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Modal Đổi tên */}
      <Modal visible={nameModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>✏️ Đổi tên hiển thị</Text>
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
              <TouchableOpacity style={styles.modalConfirmBtn} onPress={saveArtistName}>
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
            <Text style={styles.modalTitle}>🎵 Chọn Nhạc Chuông Báo Thức</Text>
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
                      <Text style={[styles.toneLabel, isSelected && styles.toneLabelActive]}>
                        {tone.label}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.previewBtn}
                      onPress={() => handlePreviewTone(tone)}
                    >
                      <Text style={styles.previewBtnText}>{isPlaying ? '⏹️ Dừng' : '▶️ Nghe'}</Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </ScrollView>
            <TouchableOpacity
              style={styles.modalConfirmBtn}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff1f5' },
  container: { padding: 16, paddingBottom: 40 },
  headerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    alignItems: 'center',
    shadowColor: '#ec4899',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 3,
  },
  headerTopRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  logoEmoji: { fontSize: 38 },
  sparkle: { fontSize: 22 },
  greetingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  greetingText: { fontSize: 21, fontWeight: '800', color: '#be185d' },
  editNameBtn: {
    backgroundColor: '#fce7f3',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  editNameText: { fontSize: 12, fontWeight: '600', color: '#be185d' },
  subTitle: { fontSize: 13, color: '#6b7280', marginTop: 2, marginBottom: 12 },
  actionRow: { flexDirection: 'row', gap: 10, width: '100%' },
  ringtoneBtn: {
    flex: 1,
    backgroundColor: '#fdf2f8',
    borderWidth: 1,
    borderColor: '#f9a8d4',
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  ringtoneBtnText: { color: '#be185d', fontWeight: '700', fontSize: 14 },
  testBtn: {
    flex: 1,
    backgroundColor: '#fef3c7',
    borderWidth: 1,
    borderColor: '#fcd34d',
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  testBtnText: { color: '#b45309', fontWeight: '700', fontSize: 14 },
  stopTestBtn: {
    marginTop: 10,
    width: '100%',
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#f87171',
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  stopTestBtnText: { color: '#b91c1c', fontWeight: '800', fontSize: 14 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: '#1f2937', marginBottom: 10 },
  label: { fontSize: 13, fontWeight: '700', color: '#374151', marginBottom: 4, marginTop: 8 },
  input: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#111827',
  },
  dateButton: {
    backgroundColor: '#fdf2f8',
    borderWidth: 1,
    borderColor: '#fbcfe8',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  dateButtonText: { fontSize: 15, fontWeight: '700', color: '#be185d' },
  pickerWrapper: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginTop: 8,
    overflow: 'hidden',
  },
  saveBtn: {
    backgroundColor: '#ec4899',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  saveBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 15 },
  listHeader: { marginBottom: 8 },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  emptyText: { color: '#6b7280', fontSize: 14 },
  bookingCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderLeftWidth: 5,
    borderLeftColor: '#ec4899',
  },
  bookingTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bookingName: { fontSize: 16, fontWeight: '800', color: '#111827' },
  deleteText: { fontSize: 13, color: '#ef4444', fontWeight: '600' },
  bookingTime: { fontSize: 14, fontWeight: '700', color: '#be185d', marginTop: 4 },
  bookingDetail: { fontSize: 13, color: '#4b5563', marginTop: 3 },
  bookingFooter: { marginTop: 10, flexDirection: 'row', justifyContent: 'flex-end' },
  dismissAlarmBtn: {
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#fca5a5',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  dismissAlarmText: { color: '#b91c1c', fontWeight: '800', fontSize: 13 },
  dismissedBadge: { color: '#059669', fontWeight: '700', fontSize: 13 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 18,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#be185d', marginBottom: 10 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  modalCancelBtn: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCancelText: { color: '#374151', fontWeight: '700' },
  modalConfirmBtn: {
    flex: 1,
    backgroundColor: '#ec4899',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalConfirmText: { color: '#ffffff', fontWeight: '800' },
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
  toneLabelActive: { color: '#be185d', fontWeight: '800' },
  previewBtn: {
    backgroundColor: '#fce7f3',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  previewBtnText: { color: '#be185d', fontWeight: '700', fontSize: 13 },
});
