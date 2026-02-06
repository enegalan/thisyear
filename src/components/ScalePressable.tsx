import { ReactNode, useRef } from "react";
import {
  Animated,
  Pressable,
  StyleProp,
  ViewStyle
} from "react-native";

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  onPress?: () => void;
  scaleTo?: number;
};

export default function ScalePressable({
  children,
  style,
  disabled,
  onPress,
  scaleTo = 0.98
}: Props) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: scaleTo,
      useNativeDriver: true,
      speed: 28,
      bounciness: 0
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 28,
      bounciness: 0
    }).start();
  };

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
      disabled={disabled}
    >
      <Animated.View
        style={[
          style,
          { transform: [{ scale }] },
          disabled ? { opacity: 0.6 } : null
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}
