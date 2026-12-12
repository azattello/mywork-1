import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Icon from '../components/Icon';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from '../utils/apiClient';
import { Toast } from '../utils/ToastManager';

const categoryIconFor = (name = '') => {
  const value = name.toLowerCase();
  if (/(ремонт|стро|сантех|электр)/.test(value)) return 'hammer-outline';
  if (/(дизайн|фото|видео|творч)/.test(value)) return 'color-palette-outline';
  if (/(достав|курьер|транспорт)/.test(value)) return 'car-outline';
  if (/(обуч|репет|язык)/.test(value)) return 'school-outline';
  if (/(уборк|клининг|дом)/.test(value)) return 'home-outline';
  if (/(красот|здоров|спорт)/.test(value)) return 'heart-outline';
  return 'briefcase-outline';
};

export default function HomePro({ navigation }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [firstName, setFirstName] = useState('');

  useEffect(() => {
    loadHomeData();
  }, []);

  const loadHomeData = async () => {
    try {
      const [userString, response] = await Promise.all([
        AsyncStorage.getItem('@currentUser'),
        apiClient.get('/api/categories'),
      ]);
      if (userString) {
        const user = JSON.parse(userString);
        setFirstName(user?.name?.trim()?.split(/\s+/)[0] || '');
      }
      const list = response?.data?.data || response?.data || [];
      setCategories(Array.isArray(list) ? list : []);
    } catch (error) {
      console.error('Error loading specialist home:', error);
      Toast.error('Не удалось загрузить данные');
    } finally {
      setLoading(false);
    }
  };

  const handleViewIncoming = () => navigation.navigate('TabPro', { screen: 'Входящие' });
  const handleViewChats = () => navigation.navigate('TabPro', { screen: 'Чаты' });
  const handleViewFeed = () => navigation.navigate('TabPro', { screen: 'Лента заявок' });

  const handleCategoryPress = (category) => {
    navigation.navigate('AvailableApplicationsScreen', {
      categoryId: category._id,
      categoryName: category.name,
    });
  };

  const handleSearch = () => {
    const query = searchText.trim();
    if (!query) {
      Toast.warning('Введите текст для поиска');
      return;
    }
    navigation.navigate('AvailableApplicationsScreen', { searchQuery: query });
  };

  const renderCategoryCard = ({ item }) => (
    <TouchableOpacity
      style={styles.categoryCard}
      onPress={() => handleCategoryPress(item)}
      activeOpacity={0.75}
    >
      <View style={styles.categoryIcon}>
        <Icon name={categoryIconFor(item.name)} size={21} color="#D94B55" />
      </View>
      <Text style={styles.categoryName} numberOfLines={2}>
        {item.name || 'Категория'}
      </Text>
      <Icon name="arrow-up-outline" size={15} color="#A1A9B5" style={styles.categoryArrow} />
    </TouchableOpacity>
  );

  const displayedCategories = categories.slice(0, 6);

  return (
    <SafeAreaView style={styles.wrapper}>
      <StatusBar backgroundColor="#F6F7F9" barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>MYWORK · ДЛЯ СПЕЦИАЛИСТОВ</Text>
            <Text style={styles.greeting}>{firstName ? `Привет, ${firstName}!` : 'Добро пожаловать!'}</Text>
            <Text style={styles.subtitle}>Найдите заказ, который подходит вам</Text>
          </View>
          <View style={styles.avatar}>
            <Icon name="person-outline" size={21} color="#354052" />
          </View>
        </View>

        <View style={styles.searchContainer}>
          <Icon size={19} color="#8792A2" name="search-outline" />
          <TextInput
            style={styles.searchInput}
            placeholder="Какой заказ ищете?"
            placeholderTextColor="#6B7280"
            accessibilityLabel="Поиск заказов"
            value={searchText}
            onChangeText={setSearchText}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          {!!searchText && (
            <TouchableOpacity
              onPress={() => setSearchText('')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityRole="button"
              accessibilityLabel="Очистить поиск"
              accessibilityLabel="Очистить поиск"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Icon size={19} color="#8792A2" name="close-circle" />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.searchSubmit}
            onPress={handleSearch}
            accessibilityLabel="Найти заказы"
          >
            <Icon name="arrow-forward" size={17} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroCircle} />
          <View style={styles.heroCopy}>
            <Text style={styles.heroEyebrow}>ВАШ СЛЕДУЮЩИЙ ЗАКАЗ</Text>
            <Text style={styles.heroTitle}>Работа ближе, чем кажется</Text>
            <Text style={styles.heroText}>Откликайтесь на заявки и находите новых клиентов.</Text>
          </View>
          <TouchableOpacity style={styles.heroButton} onPress={handleViewFeed} activeOpacity={0.8}>
            <Text style={styles.heroButtonText}>Открыть ленту</Text>
            <Icon name="arrow-forward" size={17} color="#25334D" />
          </TouchableOpacity>
          <View style={styles.heroIcon}>
            <Icon name="flash-outline" size={25} color="#F6C9C8" />
          </View>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.actionCard} onPress={handleViewIncoming} activeOpacity={0.75}>
            <View style={[styles.actionIcon, { backgroundColor: '#FFF0F0' }]}>
              <Icon name="mail-unread-outline" size={21} color="#D94B55" />
            </View>
            <View style={styles.actionCopy}>
              <Text style={styles.actionTitle}>Входящие</Text>
              <Text style={styles.actionSubtitle}>Отклики и заявки</Text>
            </View>
            <Icon name="chevron-forward" size={17} color="#9AA2AF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionCard} onPress={handleViewChats} activeOpacity={0.75}>
            <View style={[styles.actionIcon, { backgroundColor: '#EEF2FF' }]}>
              <Icon name="chatbubble-ellipses-outline" size={20} color="#5269A9" />
            </View>
            <View style={styles.actionCopy}>
              <Text style={styles.actionTitle}>Сообщения</Text>
              <Text style={styles.actionSubtitle}>Связь с клиентами</Text>
            </View>
            <Icon name="chevron-forward" size={17} color="#9AA2AF" />
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Выберите направление</Text>
            <Text style={styles.sectionSubtitle}>Заявки по вашим навыкам</Text>
          </View>
          {categories.length > 6 && (
            <TouchableOpacity onPress={() => navigation.navigate('CategoriesList')} activeOpacity={0.7} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityRole="button" accessibilityLabel="Все направления">
              <Text style={styles.viewAll}>Все</Text>
            </TouchableOpacity>
          )}
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#D94B55" style={styles.loader} />
        ) : categories.length > 0 ? (
          <FlatList
            data={displayedCategories}
            renderItem={renderCategoryCard}
            keyExtractor={(item) => item._id || item.id}
            numColumns={2}
            scrollEnabled={false}
            columnWrapperStyle={styles.categoryRow}
            contentContainerStyle={styles.categoriesGrid}
          />
        ) : (
          <View style={styles.emptyCategories}>
            <Icon name="briefcase-outline" size={23} color="#8792A2" />
            <Text style={styles.emptyText}>Категории пока не найдены</Text>
          </View>
        )}

        <View style={styles.trustCard}>
          <View style={styles.trustIcon}>
            <Icon name="shield-checkmark-outline" size={21} color="#188A62" />
          </View>
          <View style={styles.trustCopy}>
            <Text style={styles.trustTitle}>Работайте уверенно</Text>
            <Text style={styles.trustText}>Общайтесь с заказчиками напрямую и выбирайте подходящие задачи.</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#F6F7F9',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  eyebrow: {
    color: '#8B95A4',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.9,
    marginBottom: 5,
  },
  greeting: {
    color: '#202938',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: '#7C8797',
    fontSize: 12,
    marginTop: 5,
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
  searchContainer: {
    minHeight: 55,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#ECEFF3',
    paddingLeft: 15,
    paddingRight: 7,
    marginBottom: 16,
  },
  searchInput: {
    minHeight: 44,
    paddingVertical: 10,
    flex: 1,
    minWidth: 0,
    color: '#273142',
    fontSize: 13,
    paddingHorizontal: 10,
  },
  searchSubmit: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#D94B55',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    minHeight: 205,
    overflow: 'hidden',
    borderRadius: 24,
    backgroundColor: '#202B43',
    padding: 20,
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  heroCircle: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    right: -72,
    top: -67,
    backgroundColor: '#34425F',
  },
  heroCopy: {
    maxWidth: '80%',
  },
  heroEyebrow: {
    color: '#F5B8B8',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 8,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  heroText: {
    color: '#D3D9E5',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
  },
  heroButton: {
    minHeight: 41,
    alignSelf: 'flex-start',
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroButtonText: {
    color: '#25334D',
    fontSize: 12,
    fontWeight: '700',
  },
  heroIcon: {
    position: 'absolute',
    right: 18,
    top: 18,
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#FFFFFF14',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionRow: {
    gap: 9,
    marginBottom: 25,
  },
  actionCard: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#EEF0F4',
    paddingHorizontal: 12,
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  actionCopy: {
    flex: 1,
  },
  actionTitle: {
    color: '#273142',
    fontSize: 13,
    fontWeight: '700',
  },
  actionSubtitle: {
    color: '#8B95A4',
    fontSize: 10,
    marginTop: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },
  sectionTitle: {
    color: '#202938',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    color: '#8B95A4',
    fontSize: 11,
    marginTop: 4,
  },
  viewAll: {
    color: '#D94B55',
    fontSize: 12,
    fontWeight: '700',
  },
  loader: {
    marginVertical: 28,
  },
  categoriesGrid: {
    gap: 9,
    marginBottom: 18,
  },
  categoryRow: {
    gap: 9,
  },
  categoryCard: {
    flex: 1,
    minHeight: 112,
    position: 'relative',
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#EEF0F4',
    padding: 13,
    justifyContent: 'space-between',
  },
  categoryIcon: {
    width: 35,
    height: 35,
    borderRadius: 12,
    backgroundColor: '#FFF0F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryName: {
    color: '#303B4C',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    paddingRight: 12,
    marginTop: 10,
  },
  categoryArrow: {
    position: 'absolute',
    right: 12,
    bottom: 13,
    transform: [{ rotate: '45deg' }],
  },
  emptyCategories: {
    minHeight: 90,
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    gap: 8,
  },
  emptyText: {
    color: '#7C8797',
    fontSize: 12,
  },
  trustCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF6F0',
    borderRadius: 18,
    padding: 15,
    marginTop: 2,
  },
  trustIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  trustCopy: {
    flex: 1,
  },
  trustTitle: {
    color: '#24644D',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  trustText: {
    color: '#567567',
    fontSize: 10,
    lineHeight: 15,
  },
});
