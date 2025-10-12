import React from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { SPACING } from '../config';

const Logo = ({ size = 120, style }) => {
  return (
    <View style={[styles.container, style]}>
      <Image
        source={require('../assets/images/logo.png')}
        style={[styles.logo, { width: size, height: size }]}
        resizeMode="contain"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: SPACING.lg,
  },
  logo: {
    // Size is set dynamically via props
  },
});

export default Logo;

