
import React, { useEffect, useRef, useState } from 'react';

import {
  View,
  Image,
  StyleSheet,
  Dimensions,
  Animated,
  ImageSourcePropType,
} from 'react-native';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SERVER_URL = 'https://online-order-system-1.onrender.com';

type BannerItem = {
  id: number | string;
  image_path?: string | null;
};

type Slide = {
  image: ImageSourcePropType;
};

type BannerProps = {
  banners?: BannerItem[];
};

const defaultSlides: Slide[] = [
  { image: require('../assets/images/apple.jpg') },
  { image: require('../assets/images/vegetables.jpg') },
  { image: require('../assets/images/oranges.jpg') },
];

const Banner: React.FC<BannerProps> = ({ banners = [] }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const dynamicSlides: Slide[] = banners
    .filter(item => item.image_path)
    .map(item => {
      const imageUrl = item.image_path!.startsWith('http')
        ? item.image_path!
        : `${SERVER_URL}/${item.image_path!.replace(/^\/+/, '')}`;

      return { image: { uri: imageUrl } };
    });

  const slides = dynamicSlides.length > 0
    ? dynamicSlides
    : defaultSlides;

  const safeIndex = activeIndex % slides.length;
  const currentSlide = slides[safeIndex];

  useEffect(() => {
    setActiveIndex(0);
  }, [banners.length]);

  useEffect(() => {
    if (slides.length <= 1) return;

    const interval = setInterval(() => {
      setActiveIndex(previous => (previous + 1) % slides.length);
    }, 3500);

    return () => clearInterval(interval);
  }, [slides.length]);

  useEffect(() => {
    fadeAnim.setValue(0.3);

    const animation = Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    });

    animation.start();

    return () => animation.stop();
  }, [safeIndex, fadeAnim]);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[styles.banner, { opacity: fadeAnim }]}
      >
        <Image
          source={currentSlide.image}
          style={styles.bannerImage}
          resizeMode="contain"
          onError={() => console.log('Banner image failed to load')}
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
  width: SCREEN_WIDTH,
  marginTop: 0,
  paddingTop: 0,
  backgroundColor: '#FFFFFF',
},

banner: {
  width: '100%',
  height: 195,
  marginTop: 0,
  padding: 0,
  overflow: 'hidden',
  backgroundColor: '#FFFFFF',
},

bannerImage: {
  width: '100%',
  height: '100%',
},
});

export default Banner;
