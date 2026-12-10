import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Mail } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

interface EmailVerificationCardProps {
  mode: 'add' | 'verify';
  onPress: (mode: 'add' | 'verify') => void;
}

export const EmailVerificationCard = ({ mode, onPress }: EmailVerificationCardProps) => {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.messageRow}>
          <View style={styles.iconContainer}>
            <Mail size={24} color="#3478F6" strokeWidth={2} />
          </View>
          <View style={styles.message}>
            <Text style={styles.title}>
              {t(mode === 'add' ? 'home.addEmailPromptTitle' : 'home.emailPromptTitle')}
            </Text>
            <Text style={styles.description}>
              {t(mode === 'add' ? 'home.addEmailPromptDescription' : 'home.emailPromptDescription')}
            </Text>
          </View>
        </View>

        <TouchableOpacity style={styles.button} onPress={() => onPress(mode)} activeOpacity={0.8}>
          <Text style={styles.buttonText}>
            {t(mode === 'add' ? 'home.addEmailButton' : 'home.verifyEmailButton')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 8,
    borderRadius: 24,
    backgroundColor: '#F5F5F5',
  },
  card: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    backgroundColor: '#FFFFFF',
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 50,
    height: 50,
    marginRight: 20,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EAF1FF',
  },
  message: {
    flex: 1,
  },
  title: {
    color: '#000000',
    fontSize: 17,
    fontFamily: 'Switzer-Medium',
  },
  description: {
    marginTop: 2,
    color: '#666666',
    fontSize: 15,
    lineHeight: 22,
    fontFamily: 'Switzer-Regular',
  },
  button: {
    height: 40,
    paddingVertical: 8,
    marginTop: 10,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F7DF3',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Switzer-Medium',
  },
});
