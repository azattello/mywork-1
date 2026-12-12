import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  SectionList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  Alert,
} from 'react-native';
import Icon from './Icon';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from '../utils/apiClient';
import { addNotificationHandler, connectSocket } from '../utils/socketService';
import { Toast } from '../utils/ToastManager';
import { SkeletonCard } from './SkeletonLoader';

// Демо-данные только в режиме разработки; в сборке пользователь видит пустой список
const demoOrEmpty = (user) => (__DEV__ ? [createDemoConversation(user)] : []);

const createDemoConversation = (user) => {
  const userId = String(user?._id || user?.id || 'demo-current-user');
  const isSpecialist = ['specialist', 'profi'].includes(
    user?.activeRole || user?.role
  );
  const otherUser = isSpecialist
    ? { _id: 'demo-client', name: 'Алия С.', role: 'user' }
    : { _id: 'demo-specialist', name: 'Алексей С.', role: 'specialist' };
  const now = Date.now();
  const messages = [
    {
      _id: 'demo-message-1',
      from: otherUser._id,
      to: userId,
      text: 'Здравствуйте! Я посмотрел вашу заявку. Давайте обсудим детали.',
      createdAt: new Date(now - 4 * 60 * 1000).toISOString(),
    },
    {
      _id: 'demo-message-2',
      from: userId,
      to: otherUser._id,
      text: 'Добрый день! Когда сможете приступить?',
      createdAt: new Date(now - 2 * 60 * 1000).toISOString(),
    },
    {
      _id: 'demo-message-3',
      from: otherUser._id,
      to: userId,
      text: 'Могу начать завтра. Удобно обсудить детали?',
      createdAt: new Date(now - 60 * 1000).toISOString(),
    },
  ];

  return {
    _id: 'demo-conversation',
    demoMode: true,
    participants: [{ _id: userId, name: user?.name || 'Вы' }, otherUser],
    lastMessage: messages[messages.length - 1].text,
    createdAt: messages[0].createdAt,
    updatedAt: messages[messages.length - 1].createdAt,
    unreadCount: 1,
    demoMessages: messages,
  };
};

const ChatListScreen = ({ navigation }) => {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [responses, setResponses] = useState([]);

  // При возврате из чата счётчик непрочитанных уже другой
  const firstLoad = useRef(true);
  useFocusEffect(useCallback(() => {
    loadChats(firstLoad.current);
    firstLoad.current = false;
  }, []));

  useEffect(() => {
    const reload = () => loadChats(false);
    const socket = connectSocket();
    socket.on('message', reload);
    const unsubscribe = addNotificationHandler(reload);
    return () => {
      socket.off('message', reload);
      unsubscribe();
    };
  }, []);

  const loadMyResponses = async (user) => {
    try {
      const activeRole = user?.activeRole || user?.role;
      if (!['specialist', 'profi'].includes(activeRole)) {
        setResponses([]);
        return;
      }

      const userId = user?._id || user?.id || user?.userId;
      if (!userId) {
        setResponses([]);
        return;
      }

      const res = await apiClient.get(`/api/applications/specialist/${userId}`);
      const applications = res?.data?.data || res?.data || [];
      if (!Array.isArray(applications)) {
        setResponses([]);
        return;
      }

      const result = applications.flatMap((app) => {
        const myResponse = (Array.isArray(app.responses) ? app.responses : []).find((item) => {
          const specialistId = item?.specialist?._id || item?.specialist || item?.specialistId;
          return String(specialistId) === String(userId);
        });
        if (!myResponse) return [];

        return [{
          _id: myResponse._id || `${app._id}-${userId}`,
          applicationId: app._id,
          conversationId: myResponse.conversationId,
          applicationTitle: app.title || 'Заявка',
          status: myResponse.status,
          user: app.user,
        }];
      });
      setResponses(result);
    } catch (error) {
      console.log('My responses load failed', error);
      setResponses([]);
    }
  };

  const loadChats = async (showLoader = true) => {
    let loadedUser = null;
    let requestSucceeded = false;
    try {
      if (showLoader) setLoading(true);
      const userStr = await AsyncStorage.getItem('@currentUser');
      if (userStr) {
        const storedUser = JSON.parse(userStr);
        const user = {
          ...storedUser,
          _id: storedUser?._id || storedUser?.id || storedUser?.userId,
        };
        loadedUser = user;
        setCurrentUser(user);

        // Load conversations for this user
        const res = await apiClient.get('/api/conversations');
        const list = res?.data?.data || res?.data || [];
        if (!Array.isArray(list)) {
          throw new Error('Сервер вернул неверный формат списка чатов');
        }

        const userConvs = list.filter(conv =>
          conv.participants?.some((participant) => {
            const participantId = participant?._id || participant?.id || participant;
            return String(participantId) === String(user._id || user.id || user.userId);
          })
        );
        const sorted = userConvs.sort((a, b) => {
          const dateA = new Date(a.updatedAt || a.createdAt || 0);
          const dateB = new Date(b.updatedAt || b.createdAt || 0);
          return dateB - dateA;
        });
        const totalUnread = sorted.filter(conv => (conv.unreadCount || 0) > 0).length;
        if (global.setUnreadChatsCount) global.setUnreadChatsCount(totalUnread);

        setConversations(sorted.length > 0 ? sorted : demoOrEmpty(user));
        requestSucceeded = true;
        await loadMyResponses(user);
      } else {
        setCurrentUser({ _id: 'demo-current-user', name: 'Вы', role: 'user' });
        setResponses([]);
        setConversations(demoOrEmpty(null));
        requestSucceeded = true;
      }
      return requestSucceeded;
    } catch (error) {
      console.error('Error loading chats:', error);
      Toast.error('Не удалось загрузить чаты');
      if (!loadedUser) {
        setCurrentUser({ _id: 'demo-current-user', name: 'Вы', role: 'user' });
      }
      setConversations(demoOrEmpty(loadedUser));
      return false;
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      if (await loadChats(false)) Toast.success('Обновлено');
    } finally {
      setRefreshing(false);
    }
  };

  const getOtherUser = (conv) => {
    if (!conv.participants || conv.participants.length < 2) return null;
    const currentUserId = currentUser?._id || currentUser?.id || currentUser?.userId;
    const other = conv.participants.find((p) => {
      const pid = p?._id || p?.id || p;
      return String(pid) !== String(currentUserId);
    });
    return other;
  };

  const getConversationApplicationData = (conv) => {
    const applicationId = conv?.application?._id || conv?.application || conv?.applicationId || null;
    const applicationTitle = conv?.application?.title || conv?.applicationTitle || conv?.title || 'Заявка';
    return { applicationId, applicationTitle };
  };

  const handleChatPress = (conv) => {
    const other = getOtherUser(conv);
    if (other) {
      const { applicationId, applicationTitle } = getConversationApplicationData(conv);
      navigation.navigate('ChatScreen', {
        conversationId: conv._id || conv.id,
        otherUserId: other._id || other.id,
        otherUserName: other.name || 'Пользователь',
        applicationId,
        applicationTitle,
        demoMode: conv.demoMode === true,
        demoMessages: conv.demoMessages,
      });
    }
  };

  const handleDeleteChat = (conv) => {
    Alert.alert(
      'Удалить чат',
      'Чат будет удалён из списка. Это действие нельзя отменить.',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Удалить',
          style: 'destructive',
          onPress: async () => {
            try {
              const convId = conv._id || conv.id;
              await apiClient.delete(`/api/conversations/${convId}`);
              Toast.success('Чат удален');
              await loadChats();
            } catch (error) {
              console.error('Delete chat error:', error);
              Toast.error('Не удалось удалить чат');
            }
          },
        },
      ]
    );
  };

  const renderResponseItem = ({ item }) => (
    <TouchableOpacity
      style={styles.responseItem}
      onPress={() => {
        if (item.applicationId) {
          navigation.navigate('ChatScreen', {
            applicationId: item.applicationId,
            otherUserId: item.user?._id || item.user,
            otherUserName: item.user?.name || 'Заказчик',
            applicationTitle: item.applicationTitle || 'Заявка',
          });
        }
      }}
      activeOpacity={0.8}
    >
      <View style={styles.responseBadge}>
        <Icon name="send" size={12} color="#fff" />
      </View>
      <View style={styles.responseContent}>
        <Text style={styles.responseTitle} numberOfLines={1}>{item.applicationTitle || 'Отклик'}</Text>
        <Text style={styles.responseStatus}>
          {item.status === 'accepted' ? 'Принято' : item.status === 'pending' ? 'На рассмотрении' : 'Отправлен'}
        </Text>
      </View>
      <Icon name="chevron-forward" size={16} color="#999" />
    </TouchableOpacity>
  );

  const sectionedData = (() => {
    const pendingResponses = responses.filter(item => item.status === 'pending' || !item.status);
    const chatInProgress = conversations.filter(conv => {
      const appId = conv?.application?._id || conv?.application || conv?.applicationId;
      const matched = responses.find(r => r.applicationId === appId);
      return matched && matched.status === 'accepted';
    });
    const chatStarted = conversations.filter(conv => {
      const appId = conv?.application?._id || conv?.application || conv?.applicationId;
      const hasResponse = responses.some(r => r.applicationId === appId);
      return !hasResponse && conv.lastMessage;
    });
    const closed = conversations.filter(conv => {
      const appId = conv?.application?._id || conv?.application || conv?.applicationId;
      return responses.some(r => r.applicationId === appId && (r.status === 'rejected' || r.status === 'closed'));
    });

    return [
      { title: 'Отклики', data: pendingResponses },
      { title: 'Начала переписки', data: chatStarted },
      { title: 'В работе', data: chatInProgress },
      { title: 'Закрыто', data: closed },
    ].filter(section => section.data.length > 0);
  })();

  const renderSectionHeader = ({ section }) => (
    <Text style={styles.sectionTitle}>{section.title}</Text>
  );

  const renderChatItem = ({ item }) => {
    const otherUser = getOtherUser(item);
    if (!otherUser) return null;

    const lastMessage = item.lastMessage || {};
    const lastMessageTime = new Date(
      lastMessage.createdAt || item.updatedAt || item.createdAt || Date.now()
    );
    const timeStr = getTimeString(lastMessageTime);
    const preview = (typeof lastMessage === 'string' ? lastMessage : lastMessage.text) || 'Нет сообщений';
    
    // Count unread messages for this conversation
    const unreadCount = item.unreadCount || 0;

    return (
      <TouchableOpacity
        style={styles.chatItem}
        onPress={() => handleChatPress(item)}
        activeOpacity={0.8}
      >
        {/* Avatar */}
        <View style={styles.avatarBox}>
          {otherUser.avatar ? (
            <View style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Text style={styles.avatarText}>
                {otherUser.name?.[0]?.toUpperCase() || '?'}
              </Text>
            </View>
          )}
          {unreadCount > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
            </View>
          )}
        </View>

        {/* Content */}
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={[styles.name, unreadCount > 0 && styles.nameUnread]} numberOfLines={1}>
              {otherUser.name || 'Неизвестно'}
            </Text>
            <Text style={styles.time}>{timeStr}</Text>
          </View>
          <Text style={[styles.preview, unreadCount > 0 && styles.previewUnread]} numberOfLines={1}>
            {preview}
          </Text>
          {item.demoMode ? (
            <View style={styles.appTag}>
              <Icon name="flask-outline" size={12} color="#EC1B23" />
              <Text style={styles.appTagText}>Демо-переписка</Text>
            </View>
          ) : item.applicationId ? (
            <View style={styles.appTag}>
              <Icon name="document-text-outline" size={12} color="#EC1B23" />
              <Text style={styles.appTagText}>Заявка</Text>
            </View>
          ) : null}
        </View>

        {/* Action */}
        {!item.demoMode && (
          <TouchableOpacity
            style={styles.moreButton}
            onPress={() => handleDeleteChat(item)}
            accessibilityLabel="Действия с чатом"
          >
            <Icon name="ellipsis-vertical" size={20} color="#999" />
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  const getTimeString = (date) => {
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Сейчас';
    if (diffMins < 60) return `${diffMins}м`;
    if (diffHours < 24) return `${diffHours}ч`;
    if (diffDays < 7) return `${diffDays}д`;
    return date.toLocaleDateString('ru-RU', { month: 'short', day: 'numeric' });
  };

  const renderEmpty = () => (
    <View style={styles.empty}>
      <Icon name="chatbubbles-outline" size={64} color="#ddd" />
      <Text style={styles.emptyTitle}>Нет чатов</Text>
      <Text style={styles.emptySub}>Начните беседу с заказчиком или специалистом</Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Чаты</Text>
        </View>
        <View style={styles.loadingContent}>
          {[1, 2, 3].map(i => <SkeletonCard key={i} />)}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Чаты</Text>
      </View>

      <SectionList
        sections={sectionedData}
        keyExtractor={(item, index) => item?._id ? String(item._id) : `${item?.applicationId || 'chat'}-${index}`}
        renderItem={({ item, section }) => {
          if (section.title === 'Отклики') {
            return renderResponseItem({ item });
          }
          return renderChatItem({ item });
        }}
        renderSectionHeader={renderSectionHeader}
        contentContainerStyle={styles.list}
        ListEmptyComponent={renderEmpty}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#EC1B23" />}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F2',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFEF',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  headerSpacer: {
    width: 24,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  loadingContent: {
    padding: 12,
  },
  list: {
    paddingHorizontal: 8,
    paddingVertical: 12,
    paddingBottom: 24,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#222',
    marginHorizontal: 12,
    marginTop: 14,
    marginBottom: 6,
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    marginHorizontal: 8,
    marginVertical: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#EFEFEF',
  },
  avatarBox: {
    marginRight: 12,
    position: 'relative',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarPlaceholder: {
    backgroundColor: '#EC1B23',
  },
  avatarText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  unreadBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#EC1B23',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  unreadText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
    flex: 1,
  },
  nameUnread: {
    fontWeight: '700',
    color: '#EC1B23',
  },
  time: {
    fontSize: 12,
    color: '#999',
    marginLeft: 8,
  },
  preview: {
    fontSize: 13,
    color: '#666',
    marginBottom: 4,
  },
  previewUnread: {
    color: '#333',
    fontWeight: '500',
  },
  appTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff4f1',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
    gap: 4,
  },
  appTagText: {
    fontSize: 11,
    color: '#EC1B23',
    fontWeight: '500',
  },
  moreButton: {
    padding: 8,
  },
  responseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 8,
    marginVertical: 6,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EFEFEF',
  },
  responseBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#EC1B23',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  responseContent: {
    flex: 1,
  },
  responseTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#222',
  },
  responseStatus: {
    fontSize: 12,
    color: '#666',
    marginTop: 3,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginTop: 12,
  },
  emptySub: {
    fontSize: 13,
    color: '#999',
    marginTop: 6,
    textAlign: 'center',
  },
});

export default ChatListScreen;
