// Поле телефона с фиксированным префиксом +7.
// Пользователь вводит 10 цифр (можно с дефисами или пробелами), хранится только локальная часть.
import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius, touchTarget } from './theme';
import { PHONE_PREFIX, formatLocalPhone, toLocalDigits } from '../utils/phone';

export default function PhoneInput({ value, onChangeDigits, placeholder = '777-000-0000', style, editable = true }) {
  return (
    <View style={[styles.row, style, !editable && styles.disabled]}>
      <View style={styles.prefix}>
        <Text style={styles.prefixText}>{PHONE_PREFIX}</Text>
      </View>
      <TextInput
        style={styles.input}
        value={formatLocalPhone(value)}
        onChangeText={(text) => onChangeDigits(toLocalDigits(text))}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        keyboardType="phone-pad"
        maxLength={12}
        editable={editable}
        accessibilityLabel="Номер телефона без кода страны"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: touchTarget,
    marginTop: 8,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  prefix: {
    height: touchTarget,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: colors.border,
    backgroundColor: colors.background,
  },
  prefixText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  input: {
    flex: 1,
    height: touchTarget,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.text,
  },
  disabled: {
    opacity: 0.6,
  },
});
