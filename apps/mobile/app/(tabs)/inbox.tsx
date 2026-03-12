import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useNotifications } from '../../src/hooks/useNotifications';
import { NotificationItem } from '../../src/components/NotificationItem';

export default function InboxScreen() {
  const router = useRouter();
  const { notifications, isLoading, refresh, markRead, markAllRead, unreadCount } =
    useNotifications();

  const handlePress = async (id: string, ideaId?: string | null) => {
    await markRead(id);
    if (ideaId) {
      router.push(`/ideas/${ideaId}`);
    }
  };

  return (
    <View style={styles.container}>
      {unreadCount > 0 && (
        <TouchableOpacity style={styles.markAllBtn} onPress={markAllRead}>
          <Text style={styles.markAllText}>Mark all read</Text>
        </TouchableOpacity>
      )}

      <FlatList
        data={notifications}
        keyExtractor={(n) => n.id}
        renderItem={({ item }) => (
          <NotificationItem
            notification={item}
            onPress={() => handlePress(item.id, item.idea_id)}
          />
        )}
        ListEmptyComponent={
          isLoading ? null : (
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>🔔</Text>
              <Text style={styles.emptyText}>No notifications</Text>
            </View>
          )
        }
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refresh} tintColor="#6D28D9" />
        }
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111827' },
  markAllBtn: { alignSelf: 'flex-end', paddingHorizontal: 16, paddingVertical: 10 },
  markAllText: { color: '#A78BFA', fontSize: 13 },
  list: { padding: 16, paddingBottom: 32 },
  separator: { height: 8 },
  empty: { alignItems: 'center', paddingVertical: 48, gap: 8 },
  emptyEmoji: { fontSize: 40 },
  emptyText: { color: '#6B7280', fontSize: 14 },
});
