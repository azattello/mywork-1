import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Icon from './Icon';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from '../utils/apiClient';
import { addNotificationHandler } from '../utils/socketService';
import { Toast } from '../utils/ToastManager';

const EMPTY_STATS = {
  totalApplications: 0,
  activeApplications: 0,
  completedApplications: 0,
  unreadChats: 0,
};

const normalizeStatus = (status) => {
  const value = String(status || '').toLowerCase();
  if (['new', 'open'].includes(value)) return 'open';
  if (['agreed', 'in_progress'].includes(value)) return 'in_progress';
  if (['completed', 'closed', 'cancelled'].includes(value)) return 'closed';
  return value || 'open';
};

const statusLabels = {
  open: { label: 'Открыта', color: '#188A62', background: '#E8F6F0' },
  in_progress: { label: 'В работе', color: '#3867D6', background: '#EDF2FF' },
  closed: { label: 'Закрыта', color: '#687385', background: '#EFF1F4' },
};

export default function HomeCustomer({ navigation }) {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [recentApplications, setRecentApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadHomeData();
    return addNotificationHandler(() => loadHomeData(false));
  }, []);

  const loadHomeData = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);

      const userStr = await AsyncStorage.getItem('@currentUser');
      const fallbackUserStr = await AsyncStorage.getItem('@userData');
      const rawUser = userStr || fallbackUserStr;

      if (!rawUser) {
        setUser(null);
        setStats(EMPTY_STATS);
        setRecentApplications([]);
        return;
      }

      const currentUser = JSON.parse(rawUser);
      const currentUserId = currentUser?._id || currentUser?.id;
      setUser(currentUser);

      if (!currentUserId) {
        setStats(EMPTY_STATS);
        setRecentApplications([]);
        return;
      }

      const appsRes = await apiClient.get(`/api/applications/user/${currentUserId}`);
      const userApps = appsRes?.data?.data || appsRes?.data || [];

      if (!Array.isArray(userApps)) {
        setStats(EMPTY_STATS);
        setRecentApplications([]);
        return;
      }

      setStats({
        totalApplications: userApps.length,
        activeApplications: userApps.filter((app) =>
          ['open', 'in_progress'].includes(normalizeStatus(app.status))
        ).length,
        completedApplications: userApps.filter(
          (app) => normalizeStatus(app.status) === 'closed'
        ).length,
        unreadChats: 0,
      });

      setRecentApplications(
        userApps.slice(0, 3).map((app) => ({
          _id: app._id,
          title: app.title,
          status: normalizeStatus(app.status),
          budgetMin: app.budgetMin,
          budgetMax: app.budgetMax,
          createdAt: app.createdAt,
          responsesCount: Array.isArray(app.responses) ? app.responses.length : 0,
        }))
      );
    } catch (error) {
      console.error('Error loading home data:', error);
      Toast.error('Не удалось загрузить данные');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadHomeData(false);
    } finally {
      setRefreshing(false);
    }
  };

  const firstName = user?.name?.trim()?.split(/\s+/)[0];
  const openApplications = () => navigation.navigate('Мои заявки');

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#D94B55" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#D94B55" />}
      >
        <View style={styles.topBar}>
          <View>
            <Text style={styles.eyebrow}>MYWORK · ДЛЯ ВАС</Text>
            <Text style={styles.greeting}>{firstName ? `Привет, ${firstName}!` : 'Добро пожаловать!'}</Text>
          </View>
          <View style={styles.avatar}>
            <Icon name="person-outline" size={21} color="#354052" />
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroGlow} />
          <View style={styles.heroTextBlock}>
            <Text style={styles.heroEyebrow}>БЫСТРО И ПРОСТО</Text>
            <Text style={styles.heroTitle}>Найдите своего специалиста</Text>
            <Text style={styles.heroDescription}>
              Опишите задачу — подходящие мастера откликнутся сами.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.heroButton}
            onPress={() => navigation.navigate('Создать заказ')}
            activeOpacity={0.85}
          >
            <Text style={styles.heroButtonText}>Создать заявку</Text>
            <Icon name="arrow-forward" size={18} color="#fff" />
          </TouchableOpacity>
          <View style={styles.heroIcon}>
            <Icon name="sparkles-outline" size={28} color="#FFD9D8" />
          </View>
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Ваши заявки</Text>
          <TouchableOpacity onPress={openApplications} activeOpacity={0.7} hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }} accessibilityRole="button" accessibilityLabel="Все заявки">
            <Text style={styles.link}>Все заявки</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#FFF0F0' }]}>
              <Icon name="documents-outline" size={18} color="#D94B55" />
            </View>
            <Text style={styles.statValue}>{stats.totalApplications}</Text>
            <Text style={styles.statLabel}>Всего</Text>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#EAF6F0' }]}>
              <Icon name="time-outline" size={18} color="#188A62" />
            </View>
            <Text style={styles.statValue}>{stats.activeApplications}</Text>
            <Text style={styles.statLabel}>Активные</Text>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#EFF2FA' }]}>
              <Icon name="checkmark-done-outline" size={18} color="#5269A9" />
            </View>
            <Text style={styles.statValue}>{stats.completedApplications}</Text>
            <Text style={styles.statLabel}>Готово</Text>
          </View>
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Быстрый доступ</Text>
        </View>
        <View style={styles.shortcuts}>
          <TouchableOpacity
            style={styles.shortcut}
            onPress={() => navigation.navigate('SpecialistsCatalog')}
            activeOpacity={0.75}
          >
            <View style={[styles.shortcutIcon, { backgroundColor: '#EEF2FF' }]}>
              <Icon name="search-outline" size={21} color="#5269A9" />
            </View>
            <Text style={styles.shortcutTitle}>Специалисты</Text>
            <Text style={styles.shortcutSubtitle}>Найти мастера</Text>
            <Icon name="chevron-forward" size={17} color="#9AA2AF" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.shortcut}
            onPress={() => navigation.navigate('Чаты')}
            activeOpacity={0.75}
          >
            <View style={[styles.shortcutIcon, { backgroundColor: '#EAF6F0' }]}>
              <Icon name="chatbubble-ellipses-outline" size={20} color="#188A62" />
            </View>
            <Text style={styles.shortcutTitle}>Сообщения</Text>
            <Text style={styles.shortcutSubtitle}>Ваши диалоги</Text>
            <Icon name="chevron-forward" size={17} color="#9AA2AF" />
          </TouchableOpacity>
        </View>

        {recentApplications.length > 0 ? (
          <View style={styles.recentSection}>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Недавние заявки</Text>
              <TouchableOpacity onPress={openApplications} activeOpacity={0.7} hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }} accessibilityRole="button" accessibilityLabel="Все заявки">
                <Text style={styles.link}>Показать все</Text>
              </TouchableOpacity>
            </View>
            {recentApplications.map((app) => {
              const status = statusLabels[app.status] || statusLabels.open;
              const hasBudget = Number(app.budgetMin) > 0 && Number(app.budgetMax) > 0;
              return (
                <TouchableOpacity
                  key={app._id}
                  style={styles.applicationCard}
                  onPress={() =>
                    navigation.navigate('ApplicationDetailScreen', { applicationId: app._id })
                  }
                  activeOpacity={0.75}
                >
                  <View style={styles.applicationTop}>
                    <Text style={styles.applicationTitle} numberOfLines={1}>
                      {app.title || 'Новая заявка'}
                    </Text>
                    <View style={[styles.statusBadge, { backgroundColor: status.background }]}>
                      <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
                    </View>
                  </View>
                  <Text style={styles.applicationMeta}>
                    {hasBudget ? `${app.budgetMin}–${app.budgetMax} ₸` : 'Бюджет не указан'}
                  </Text>
                  <View style={styles.applicationFooter}>
                    <View style={styles.responseCount}>
                      <Icon name="chatbubble-outline" size={14} color="#7C8797" />
                      <Text style={styles.metaText}>{app.responsesCount} откликов</Text>
                    </View>
                    <Text style={styles.metaText}>
                      {app.createdAt
                        ? new Date(app.createdAt).toLocaleDateString('ru-RU', {
                            day: 'numeric',
                            month: 'short',
                          })
                        : ''}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Icon name="document-text-outline" size={25} color="#D94B55" />
            </View>
            <Text style={styles.emptyTitle}>Заявок пока нет</Text>
            <Text style={styles.emptyText}>
              Создайте первую — и специалисты смогут предложить свою помощь.
            </Text>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => navigation.navigate('Создать заказ')}
              activeOpacity={0.85}
            >
              <Text style={styles.emptyButtonText}>Создать заявку</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F7F9',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  eyebrow: {
    color: '#8B95A4',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 5,
  },
  greeting: {
    color: '#202938',
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9ECF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    minHeight: 224,
    overflow: 'hidden',
    borderRadius: 25,
    backgroundColor: '#202B43',
    padding: 22,
    justifyContent: 'space-between',
    marginBottom: 28,
  },
  heroGlow: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    right: -66,
    top: -64,
    backgroundColor: '#34425F',
  },
  heroTextBlock: {
    maxWidth: '82%',
  },
  heroEyebrow: {
    color: '#F5B8B8',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
    marginBottom: 9,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 23,
    lineHeight: 29,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  heroDescription: {
    color: '#D3D9E5',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
  },
  heroButton: {
    alignSelf: 'flex-start',
    minHeight: 44,
    borderRadius: 14,
    backgroundColor: '#D94B55',
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  heroIcon: {
    position: 'absolute',
    right: 20,
    top: 20,
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: '#FFFFFF14',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeading: {
    minHeight: 26,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 13,
  },
  sectionTitle: {
    color: '#202938',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  link: {
    color: '#D94B55',
    fontSize: 12,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 27,
  },
  statCard: {
    flex: 1,
    minHeight: 112,
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    padding: 13,
    borderWidth: 1,
    borderColor: '#EEF0F4',
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 9,
  },
  statValue: {
    color: '#202938',
    fontSize: 20,
    fontWeight: '800',
  },
  statLabel: {
    color: '#7C8797',
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  shortcuts: {
    gap: 10,
    marginBottom: 27,
  },
  shortcut: {
    minHeight: 72,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EEF0F4',
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
  },
  shortcutIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  shortcutTitle: {
    color: '#273142',
    fontSize: 13,
    fontWeight: '700',
  },
  shortcutSubtitle: {
    position: 'absolute',
    left: 67,
    bottom: 14,
    color: '#8B95A4',
    fontSize: 11,
  },
  recentSection: {
    marginBottom: 8,
  },
  applicationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: '#EEF0F4',
    marginBottom: 10,
  },
  applicationTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  applicationTitle: {
    flex: 1,
    color: '#273142',
    fontSize: 14,
    fontWeight: '700',
  },
  statusBadge: {
    borderRadius: 9,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  applicationMeta: {
    color: '#5D6878',
    fontSize: 12,
    marginTop: 8,
  },
  applicationFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  responseCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    color: '#8B95A4',
    fontSize: 11,
  },
  emptyState: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EEF0F4',
    paddingHorizontal: 24,
    paddingVertical: 25,
    marginTop: 4,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: '#FFF0F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    color: '#202938',
    fontSize: 16,
    fontWeight: '800',
  },
  emptyText: {
    color: '#7C8797',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 7,
    marginBottom: 16,
  },
  emptyButton: {
    minHeight: 42,
    borderRadius: 13,
    backgroundColor: '#D94B55',
    paddingHorizontal: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
