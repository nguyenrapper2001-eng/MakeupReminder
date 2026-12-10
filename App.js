import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  Alert,
  SafeAreaView,
  Platform,
  KeyboardAvoidingView,
  Animated,
  Easing,
  Modal,
} from 'react-native';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAudioPlayer, setAudioModeAsync } from 'expo-audio';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

const STORAGE_KEY = '@makeup_bookings_v1';
const ARTIST_NAME_KEY = '@makeup_artist_name_v1';
const RINGTONE_KEY = '@makeup_ringtone_v1';

const RINGTONES = [
  { id: 'default', label: '🔔 Chuông mặc định iPhone', fileName: 'default', source: null },
  { id: '1', label: '🎵 Nhạc chuông 1', fileName: 'NHAC1.wav', source: require('./assets/sounds/NHAC1.wav') },
  { id: '2', label: '🎵 Nhạc chuông 2', fileName: 'NHAC2.wav', source: require('./assets/sounds/NHAC2.wav') },
  { id: '3', label: '🎵 Nhạc chuông 3', fileName: 'NHAC3.wav', source: require('./assets/sounds/NHAC3.wav') },
  { id: '4', label: '🎵 Nhạc chuông 4', fileName: 'NHAC4.wav', source: require('./assets/sounds/NHAC4.wav') },
  { id: '5', label: '🎵 Nhạc chuông 5', fileName: 'NHAC5.wav', source: require('./assets/sounds/NHAC5.wav') },
  { id: '6', label: '🎵 Nhạc chuông 6', fileName: 'NHAC6.wav', source: require('./assets/sounds/NHAC6.wav') },
  { id: '7', label: '🎵 Nhạc chuông 7', fileName: 'NHAC7.wav', source: require('./assets/sounds/NHAC7.wav') },
  { id: '8', label: '🎵 Nhạc chuông 8', fileName: 'NHAC8.wav', source: require('./assets/sounds/NHAC8.wav') },
  { id: '9', label: '🎵 Nhạc chuông 9', fileName: 'NHAC9.wav', source: require('./assets/sounds/NHAC9.wav') },
  { id: '10', label: '🎵 Nhạc chuông 10', fileName: 'NHAC10.wav', source: require('./assets/sounds/NHAC10.wav') },
];

function Sparkle({ style, delay = 0, symbol = '✨', size = 18 }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [anim, delay]);

  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  const opacity = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.35, 1, 0.35] });
  const scale = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.85, 1.2, 0.85] });

  return (
    <Animated.Text style={[style, { fontSize: size, opacity, transform: [{ translateY }, { scale }] }]}>
      {symbol}
    </Animated.Text>
  );
}

export default function App() {
  const [artistName, setArtistName] = useState('Tuyền Tuyền');
  const [tempName, setTempName] = useState('');
  const [nameModalVisible, setNameModalVisible] = useState(false);

  const [selectedRingtone, setSelectedRingtone] = useState(RINGTONES[0]);
  const [ringtoneModalVisible, setRingtoneModalVisible] = useState(false);
  const [playingId, setPlayingId] = useState(null);
  const previewPlayer = useAudioPlayer(null);

  const [bookings, setBookings] = useState([]);
  const [clientName, setClientName] = useState('');
  const [phoneAndAddress, setPhoneAndAddress] = useState('');
  const [serviceNote, setServiceNote] = useState('');
  const [date, setDate] = useState(new Date(Date.now() + 3 * 60 * 60 * 1000));

  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    registerForNotifications();
    loadInitialData();
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.12,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [pulseAnim]);

  async function registerForNotifications() {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync({
        ios: { allowAlert: true, allowBadge: true, allowSound: true },
      });
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      Alert.alert('Chưa cấp quyền thông báo', 'Vào Cài đặt > Thông báo để bật chuông nhắc lịch nhé!');
    }
  }

  async function loadInitialData() {
    try {
      const [savedBookings, savedName, savedRingtoneId] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEY),
        AsyncStorage.getItem(ARTIST_NAME_KEY),
        AsyncStorage.getItem(RINGTONE_KEY),
      ]);
      if (savedBookings) setBookings(sortBookings(JSON.parse(savedBookings)));
      if (savedName) setArtistName(savedName);
      if (savedRingtoneId) {
        const found = RINGTONES.find((r) => r.id === savedRingtoneId);
        if (found) setSelectedRingtone(found);
      }
    } catch (e) {
      console.error('Lỗi đọc dữ liệu:', e);
    }
  }

  async function handleSaveArtistName() {
    const clean = tempName.trim();
    if (!clean) {
      Alert.alert('Chú ý', 'Bạn hãy nhập tên muốn hiển thị nhé!');
      return;
    }
    setArtistName(clean);
    await AsyncStorage.setItem(ARTIST_NAME_KEY, clean);
    setNameModalVisible(false);
  }

  function handlePreviewRingtone(item) {
    if (!item.source) {
      previewPlayer.pause();
      setPlayingId(null);
      Alert.alert('Chuông mặc định', 'Đây là tiếng chuông mặc định của hệ thống iPhone.');
      return;
    }
    if (playingId === item.id) {
      previewPlayer.pause();
      setPlayingId(null);
      return;
    }
    try {
      previewPlayer.replace(item.source);
      previewPlayer.seekTo(0);
      previewPlayer.play();
      setPlayingId(item.id);
    } catch (err) {
      Alert.alert('Lỗi phát nhạc', 'File nhạc này không đúng chuẩn WAV hoặc bị lỗi định dạng.');
    }
  }

  async function handleSelectRingtone(item) {
    setSelectedRingtone(item);
    await AsyncStorage.setItem(RINGTONE_KEY, item.id);
  }

  function closeRingtoneModal() {
    previewPlayer.pause();
    setPlayingId(null);
    setRingtoneModalVisible(false);
  }

  async function saveBookings(newList) {
    try {
      const sorted = sortBookings(newList);
      setBookings(sorted);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
    } catch (e) {
      console.error('Lỗi lưu dữ liệu:', e);
    }
  }

  function sortBookings(list) {
    return [...list].sort((a, b) => new Date(a.dateISO) - new Date(b.dateISO));
  }

  async function scheduleReminders(booking) {
    const appointmentTime = new Date(booking.dateISO).getTime();
    const now = Date.now();
    const notificationIds = [];

    const reminders = [
      {
        offsetMs: 2 * 60 * 60 * 1000,
        title: `⏰ ${artistName} ơi, còn 2 tiếng nữa đến lịch Makeup!`,
        body: `Khách: ${booking.clientName} - ${booking.phoneAndAddress || 'Chưa ghi địa chỉ'}. Chuẩn bị cốp đồ nhé!`,
      },
      {
        offsetMs: 30 * 60 * 1000,
        title: `💄 LỊCH MAKEUP SAU 30 PHÚT!`,
        body: `Khách: ${booking.clientName} (${booking.serviceNote || 'Makeup'}). Xuất phát ngay kẻo trễ!`,
      },
    ];

    for (const item of reminders) {
      const triggerTime = appointmentTime - item.offsetMs;
      if (triggerTime > now + 5000) {
        const id = await Notifications.scheduleNotificationAsync({
          content: {
            title: item.title,
            body: item.body,
            sound: selectedRingtone.fileName,
            interruptionLevel: 'timeSensitive',
          },
          trigger: {
            type: 'date',
            date: new Date(triggerTime),
          },
        });
        notificationIds.push(id);
      }
    }

    return notificationIds;
  }

  async function handleAddBooking() {
    if (!clientName.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên khách hàng.');
      return;
    }
    if (date.getTime() <= Date.now()) {
      Alert.alert('Sai thời gian', 'Giờ hẹn phải ở trong tương lai.');
      return;
    }

    const newBooking = {
      id: Date.now().toString(),
      clientName: clientName.trim(),
      phoneAndAddress: phoneAndAddress.trim(),
      serviceNote: serviceNote.trim(),
      dateISO: date.toISOString(),
      notificationIds: [],
    };

    newBooking.notificationIds = await scheduleReminders(newBooking);
    await saveBookings([...bookings, newBooking]);

    setClientName('');
    setPhoneAndAddress('');
    setServiceNote('');
    Alert.alert(
      '✨ Đã lên lịch thành công!',
      `Đã đặt ${newBooking.notificationIds.length} chuông (${selectedRingtone.label}) cho khách ${newBooking.clientName}.`
    );
  }

  async function handleDeleteBooking(item) {
    Alert.alert('Xóa lịch hẹn', `Xóa lịch của khách ${item.clientName}?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          if (item.notificationIds?.length) {
            for (const notifId of item.notificationIds) {
              await Notifications.cancelScheduledNotificationAsync(notifId);
            }
          }
          await saveBookings(bookings.filter((b) => b.id !== item.id));
        },
      },
    ]);
  }

  async function handleTestNotification() {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `💄 ${artistName} ơi, test chuông nhắc lịch!`,
        body: `Bài đã chọn: ${selectedRingtone.label} (nhạc riêng sẽ kêu khi đóng gói file .ipa)`,
        sound: selectedRingtone.fileName,
      },
      trigger: { type: 'timeInterval', seconds: 5 },
    });
    Alert.alert('Đang test chuông', 'Hãy khóa màn hình iPhone, chuông sẽ kêu sau 5 giây!');
  }

  function formatDateTime(isoString) {
    return new Date(isoString).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  const upcomingCount = bookings.filter((b) => new Date(b.dateISO).getTime() >= Date.now()).length;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View style={styles.heroCard}>
          <Sparkle style={styles.sparkleTopLeft} delay={0} symbol="✨" size={18} />
          <Sparkle style={styles.sparkleTopRight} delay={600} symbol="🌸" size={16} />
          <Sparkle style={styles.sparkleBottomRight} delay={1100} symbol="💎" size={14} />

          <View style={styles.heroTopRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.welcomeLabel}>Makeup Studio Planner</Text>
              <View style={styles.greetingRow}>
                <Animated.Text style={[styles.heroIcon, { transform: [{ scale: pulseAnim }] }]}>
                  💄
                </Animated.Text>
                <Text style={styles.greetingText} numberOfLines={1}>
                  Xin chào, {artistName}!
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.editNameBtn}
              onPress={() => {
                setTempName(artistName);
                setNameModalVisible(true);
              }}
            >
              <Text style={styles.editNameText}>✏️ Đổi tên</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.heroBottomRow}>
            <View style={styles.statBadge}>
              <Text style={styles.statBadgeText}>📅 Sắp tới: {upcomingCount}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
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
          </View>
        </View>

        <View style={styles.formCard}>
          <TextInput
            style={styles.input}
            placeholder="Tên khách hàng *"
            placeholderTextColor="#9CA3AF"
            value={clientName}
            onChangeText={setClientName}
          />
          <TextInput
            style={styles.input}
            placeholder="SĐT & Địa chỉ đến làm"
            placeholderTextColor="#9CA3AF"
            value={phoneAndAddress}
            onChangeText={setPhoneAndAddress}
          />
          <TextInput
            style={styles.input}
            placeholder="Gói makeup / Tiền cọc / Ghi chú"
            placeholderTextColor="#9CA3AF"
            value={serviceNote}
            onChangeText={setServiceNote}
          />

          <View style={styles.dateRow}>
            <Text style={styles.dateLabel}>🕒 Ngày giờ hẹn:</Text>
            <DateTimePicker
              value={date}
              mode="datetime"
              display="compact"
              locale="vi-VN"
              themeVariant="light"
              minimumDate={new Date()}
              onChange={(event, selectedDate) => {
                if (selectedDate) setDate(selectedDate);
              }}
            />
          </View>

          <TouchableOpacity style={styles.addBtn} onPress={handleAddBooking}>
            <Text style={styles.addBtnText}>✨ Lưu Lịch & Đặt Chuông</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Danh sách lịch hẹn ({bookings.length})</Text>

        <FlatList
          data={bookings}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 30 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyIcon}>🌸</Text>
              <Text style={styles.emptyText}>Chưa có lịch hẹn nào. Thêm khách đầu tiên nhé!</Text>
            </View>
          }
          renderItem={({ item }) => {
            const isPast = new Date(item.dateISO).getTime() < Date.now();
            return (
              <View style={[styles.bookingCard, isPast && styles.pastCard]}>
                <View style={{ flex: 1 }}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={styles.cardTime}>🕒 {formatDateTime(item.dateISO)}</Text>
                    <View style={[styles.statusPill, isPast ? styles.statusPast : styles.statusActive]}>
                      <Text style={[styles.statusText, isPast ? styles.statusTextPast : styles.statusTextActive]}>
                        {isPast ? 'Đã qua' : 'Đã đặt chuông'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.cardName}>{item.clientName}</Text>
                  {!!item.phoneAndAddress && <Text style={styles.cardDetail}>📍 {item.phoneAndAddress}</Text>}
                  {!!item.serviceNote && <Text style={styles.cardDetail}>💎 {item.serviceNote}</Text>}
                </View>
                <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDeleteBooking(item)}>
                  <Text style={styles.deleteBtnText}>Xóa</Text>
                </TouchableOpacity>
              </View>
            );
          }}
        />

        <Modal visible={nameModalVisible} transparent animationType="fade" onRequestClose={() => setNameModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>✨ Đổi tên thợ Makeup</Text>
              <Text style={styles.modalSub}>Nhập tên của bạn để app hiển thị lời chào & chuông nhắc riêng:</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Ví dụ: Tuyền Tuyền, Minh Anh..."
                placeholderTextColor="#9CA3AF"
                value={tempName}
                onChangeText={setTempName}
                autoFocus
              />
              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setNameModalVisible(false)}>
                  <Text style={styles.modalCancelText}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSaveArtistName}>
                  <Text style={styles.modalSaveText}>Lưu tên</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <Modal visible={ringtoneModalVisible} transparent animationType="slide" onRequestClose={closeRingtoneModal}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalCard, { maxHeight: '78%' }]}>
              <Text style={styles.modalTitle}>🎵 Chọn nhạc chuông báo</Text>
              <Text style={styles.modalSub}>Chạm vào ô để tích chọn, bấm ▶️ để nghe thử:</Text>
              <FlatList
                data={RINGTONES}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => {
                  const isSelected = selectedRingtone.id === item.id;
                  const isPlaying = playingId === item.id;
                  return (
                    <View style={[styles.ringtoneRow, isSelected && styles.ringtoneRowSelected]}>
                      <TouchableOpacity
                        style={styles.ringtoneSelectArea}
                        onPress={() => handleSelectRingtone(item)}
                      >
                        <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                          {isSelected && <Text style={styles.checkboxTick}>✓</Text>}
                        </View>
                        <Text style={[styles.ringtoneName, isSelected && styles.ringtoneNameSelected]}>
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                      {!!item.source && (
                        <TouchableOpacity style={styles.previewBtn} onPress={() => handlePreviewRingtone(item)}>
                          <Text style={styles.previewBtnText}>{isPlaying ? '⏸ Dừng' : '▶️ Nghe'}</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  );
                }}
              />
              <TouchableOpacity style={[styles.modalSaveBtn, { alignSelf: 'flex-end', marginTop: 12 }]} onPress={closeRingtoneModal}>
                <Text style={styles.modalSaveText}>Xong</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF5F8', paddingHorizontal: 16 },
  heroCard: {
    backgroundColor: '#BE185D',
    borderRadius: 20,
    padding: 16,
    marginTop: 8,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#BE185D',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  sparkleTopLeft: { position: 'absolute', top: 8, left: 10 },
  sparkleTopRight: { position: 'absolute', top: 10, right: 14 },
  sparkleBottomRight: { position: 'absolute', bottom: 8, right: 16 },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  welcomeLabel: { fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase', color: '#FBCFE8', fontWeight: '600', marginBottom: 2, marginLeft: 20 },
  greetingRow: { flexDirection: 'row', alignItems: 'center' },
  heroIcon: { fontSize: 24, marginRight: 6 },
  greetingText: { fontSize: 22, fontWeight: '700', fontStyle: 'italic', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', color: '#FFFFFF', flexShrink: 1 },
  editNameBtn: { backgroundColor: 'rgba(255,255,255,0.22)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)', marginLeft: 8 },
  editNameText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  heroBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  statBadge: { backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  statBadgeText: { color: '#FFF1F2', fontSize: 12, fontWeight: '600' },
  ringtoneBtn: { backgroundColor: '#FCE7F3', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  ringtoneBtnText: { color: '#9D174D', fontWeight: '700', fontSize: 12 },
  testBtn: { backgroundColor: '#FFF1F2', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  testBtnText: { color: '#9D174D', fontWeight: '700', fontSize: 12 },
  formCard: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#FCE7F3', shadowColor: '#F472B6', shadowOpacity: 0.08, shadowRadius: 8, elevation: 2 },
  input: { backgroundColor: '#FFF9FB', borderWidth: 1, borderColor: '#FBCFE8', borderRadius: 12, padding: 11, marginBottom: 9, fontSize: 15, color: '#111827' },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, paddingHorizontal: 2 },
  dateLabel: { fontSize: 15, fontWeight: '600', color: '#831843' },
  addBtn: { backgroundColor: '#DB2777', padding: 13, borderRadius: 12, alignItems: 'center', shadowColor: '#DB2777', shadowOpacity: 0.25, shadowRadius: 6, elevation: 3 },
  addBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#831843', marginTop: 16, marginBottom: 8 },
  emptyBox: { alignItems: 'center', marginTop: 24 },
  emptyIcon: { fontSize: 32, marginBottom: 6 },
  emptyText: { textAlign: 'center', color: '#9CA3AF', fontSize: 14 },
  bookingCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', padding: 14, borderRadius: 14, marginBottom: 10, borderWidth: 1, borderColor: '#FCE7F3', borderLeftWidth: 5, borderLeftColor: '#DB2777' },
  pastCard: { opacity: 0.55, borderLeftColor: '#9CA3AF' },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  cardTime: { fontSize: 13, fontWeight: '700', color: '#BE185D' },
  statusPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  statusActive: { backgroundColor: '#FCE7F3' },
  statusPast: { backgroundColor: '#F3F4F6' },
  statusText: { fontSize: 11, fontWeight: '600' },
  statusTextActive: { color: '#9D174D' },
  statusTextPast: { color: '#6B7280' },
  cardName: { fontSize: 17, fontWeight: '700', color: '#111827' },
  cardDetail: { fontSize: 13, color: '#4B5563', marginTop: 3 },
  deleteBtn: { backgroundColor: '#FEE2E2', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, marginLeft: 10 },
  deleteBtnText: { color: '#DC2626', fontWeight: '700', fontSize: 13 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#FBCFE8' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#831843', marginBottom: 6 },
  modalSub: { fontSize: 13, color: '#4B5563', marginBottom: 12 },
  modalInput: { backgroundColor: '#FFF9FB', borderWidth: 1, borderColor: '#F472B6', borderRadius: 12, padding: 12, fontSize: 15, color: '#111827', marginBottom: 16 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end' },
  modalCancelBtn: { paddingHorizontal: 16, paddingVertical: 10, marginRight: 8 },
  modalCancelText: { color: '#6B7280', fontWeight: '600', fontSize: 15 },
  modalSaveBtn: { backgroundColor: '#DB2777', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  modalSaveText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  ringtoneRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, marginBottom: 6, backgroundColor: '#FFF9FB', borderWidth: 1, borderColor: '#FCE7F3' },
  ringtoneRowSelected: { backgroundColor: '#FCE7F3', borderColor: '#DB2777' },
  ringtoneSelectArea: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#F472B6', marginRight: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  checkboxSelected: { backgroundColor: '#DB2777', borderColor: '#DB2777' },
  checkboxTick: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  ringtoneName: { fontSize: 14, color: '#111827', fontWeight: '500', flexShrink: 1 },
  ringtoneNameSelected: { color: '#9D174D', fontWeight: '700' },
  previewBtn: { backgroundColor: '#FFFFFF', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: '#F472B6', marginLeft: 8 },
  previewBtnText: { color: '#BE185D', fontSize: 12, fontWeight: '700' },
});