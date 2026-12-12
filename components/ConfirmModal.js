import React, { useImperativeHandle, useState } from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity } from 'react-native';

const DEFAULT_BUTTONS = [{ text: 'ОК' }];

// Окно с теми же аргументами, что у Alert.alert. В web-версии react-native-web
// сам Alert ничего не показывает, поэтому App.js направляет его вызовы сюда.
const ConfirmModal = React.forwardRef((props, ref) => {
  const [queue, setQueue] = useState([]);
  const current = queue[0];

  useImperativeHandle(ref, () => ({
    show: (title, message, buttons) => {
      const next = {
        title: title ? String(title) : '',
        message: message ? String(message) : '',
        buttons: buttons?.length ? buttons : DEFAULT_BUTTONS,
      };
      // Одинаковые ошибки от параллельных запросов показываем один раз
      setQueue((items) => (
        items.some((item) => item.title === next.title && item.message === next.message) ? items : [...items, next]
      ));
    },
  }), []);

  // Монтируем только на время показа: так окно оказывается поверх уже открытых модальных окон
  if (!current) return null;

  const press = (button) => {
    setQueue((items) => items.slice(1));
    button?.onPress?.();
  };

  const dismiss = () => press(
    current.buttons.length === 1
      ? current.buttons[0]
      : current.buttons.find((button) => button.style === 'cancel')
  );

  return (
    <Modal visible transparent animationType="fade" onRequestClose={dismiss}>
      <View style={styles.overlay}>
        <View style={styles.modal} accessibilityRole="alert">
          {!!current.title && <Text style={styles.title}>{current.title}</Text>}
          {!!current.message && <Text style={styles.message}>{current.message}</Text>}
          <View style={[styles.buttons, current.buttons.length > 2 && styles.buttonsColumn]}>
            {current.buttons.map((button, index) => {
              const isCancel = button.style === 'cancel';
              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.button,
                    current.buttons.length <= 2 && styles.buttonInRow,
                    isCancel && styles.cancelButton,
                  ]}
                  onPress={() => press(button)}
                  accessibilityRole="button"
                >
                  <Text style={[styles.buttonText, isCancel && styles.cancelButtonText]}>{button.text || 'ОК'}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modal: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    maxWidth: 360,
    width: '100%',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  buttons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  buttonsColumn: {
    flexDirection: 'column',
  },
  button: {
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EC1B23',
  },
  buttonInRow: {
    flex: 1,
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  cancelButton: {
    backgroundColor: '#F0F0F0',
  },
  cancelButtonText: {
    color: '#666',
  },
});

export default ConfirmModal;
