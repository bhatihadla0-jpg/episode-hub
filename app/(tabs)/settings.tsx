import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Shield,
  Bell,
  Moon,
  Trash2,
  Info,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react-native';
import { useAppStore } from '@/store/appStore';
import { Colors, Spacing, FontSizes, BorderRadius, ADMIN_PIN } from '@/constants/theme';

export default function SettingsScreen() {
  const router = useRouter();
  const [showAdminPrompt, setShowAdminPrompt] = useState(false);

  const preferences = useAppStore((state) => state.preferences);
  const toggleNotifications = useAppStore((state) => state.toggleNotifications);
  const clearWatchHistory = useAppStore((state) => state.clearWatchHistory);

  const handleClearHistory = () => {
    Alert.alert(
      'Clear Watch History',
      'Are you sure you want to clear your entire watch history?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: clearWatchHistory,
        },
      ]
    );
  };

  const handleAdminAccess = () => {
    setShowAdminPrompt(true);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Notifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          <View style={styles.card}>
            <TouchableOpacity style={styles.settingItem}>
              <View style={styles.settingLeft}>
                <View style={[styles.iconContainer, { backgroundColor: Colors.backgroundTertiary }]}>
                  <Bell size={20} color={Colors.primary} />
                </View>
                <View>
                  <Text style={styles.settingTitle}>Notifications</Text>
                  <Text style={styles.settingSubtitle}>
                    Get notified about new episodes
                  </Text>
                </View>
              </View>
              <Switch
                value={preferences.notificationsEnabled}
                onValueChange={toggleNotifications}
                trackColor={{ false: Colors.backgroundTertiary, true: Colors.primary }}
                thumbColor={Colors.text}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Data */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data</Text>
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.settingItem}
              onPress={handleClearHistory}>
              <View style={styles.settingLeft}>
                <View style={[styles.iconContainer, { backgroundColor: Colors.backgroundTertiary }]}>
                  <Trash2 size={20} color={Colors.error} />
                </View>
                <View>
                  <Text style={styles.settingTitle}>Clear Watch History</Text>
                  <Text style={styles.settingSubtitle}>
                    Remove all watched history data
                  </Text>
                </View>
              </View>
              <ChevronRight size={20} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Admin (Hidden) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Admin</Text>
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.settingItem}
              onPress={() => router.push('/admin')}>
              <View style={styles.settingLeft}>
                <View style={[styles.iconContainer, { backgroundColor: Colors.backgroundTertiary }]}>
                  <Shield size={20} color={Colors.warning} />
                </View>
                <View>
                  <Text style={styles.settingTitle}>Admin Panel</Text>
                  <Text style={styles.settingSubtitle}>
                    Manage episodes (PIN required)
                  </Text>
                </View>
              </View>
              <ChevronRight size={20} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.card}>
            <View style={styles.settingItem}>
              <View style={styles.settingLeft}>
                <View style={[styles.iconContainer, { backgroundColor: Colors.backgroundTertiary }]}>
                  <Info size={20} color={Colors.textSecondary} />
                </View>
                <View>
                  <Text style={styles.settingTitle}>App Version</Text>
                  <Text style={styles.settingSubtitle}>1.0.0</Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Episode Hub</Text>
          <Text style={styles.footerSubtext}>Made with love</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingTop: 60,
    paddingBottom: Spacing.md,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.backgroundSecondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    color: Colors.text,
    fontSize: FontSizes.xxxl,
    fontFamily: 'Inter-Bold',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  section: {
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.lg,
  },
  sectionTitle: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Medium',
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  card: {
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  settingTitle: {
    color: Colors.text,
    fontSize: FontSizes.md,
    fontFamily: 'Inter-Medium',
  },
  settingSubtitle: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Regular',
    marginTop: 2,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  footerText: {
    color: Colors.text,
    fontSize: FontSizes.lg,
    fontFamily: 'Inter-Bold',
  },
  footerSubtext: {
    color: Colors.textMuted,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Regular',
    marginTop: Spacing.xs,
  },
});
