
import React, {useEffect, useRef, useState} from 'react';
import {
  View,
  Text,
  ImageBackground,
  StyleSheet,
  useWindowDimensions,
  Animated,
  ImageSourcePropType,
} from 'react-native';

const SERVER_URL = 'https://online-order-system-1.onrender.com';

type BannerItem = {
  id: number | string;
  image_path?: string | null;
};

type Slide = {
  image: ImageSourcePropType;
  title: string;
  subtitle: string;
};

type BannerProps = {
  banners?: BannerItem[];
};

const defaultSlides: Slide[] = [
  {
    image: require('../assets/images/apple.jpg'),
    title: 'Apple For Live Healthy',
    subtitle: 'Fresh apples for a healthy life. Enjoy the goodness of nature!',
  },
  {
    image: require('../assets/images/vegetables.jpg'),
    title: 'Vegetable For Live Healthy',
    subtitle: 'Eat fresh vegetables every day and nourish your body naturally.',
  },
  {
    image: require('../assets/images/oranges.jpg'),
    title: 'Fruit For Live Healthy',
    subtitle:
      'Orange Nova originated in the jungles of Jamaica and is rare worldwide. Enjoy its unique taste!',
  },
];

const Banner: React.FC<BannerProps> = ({banners = []}) => {
  const {width} = useWindowDimensions();

  const [activeIndex, setActiveIndex] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const dynamicSlides: Slide[] = banners
    .filter(item => Boolean(item.image_path))
    .map((item, index) => {
      const imagePath = item.image_path as string;

      const imageUrl = imagePath.startsWith('http')
        ? imagePath
        : `${SERVER_URL}/${imagePath.replace(/^\/+/, '')}`;

      const text = defaultSlides[index % defaultSlides.length];

      return {
        image: {uri: imageUrl},
        title: text.title,
        subtitle: text.subtitle,
      };
    });

  const slides =
    dynamicSlides.length > 0 ? dynamicSlides : defaultSlides;

  const safeIndex = activeIndex % slides.length;
  const currentSlide = slides[safeIndex];

  const bannerHeight = Math.round(width * 0.305);

  useEffect(() => {
    setActiveIndex(0);
  }, [banners.length]);

  useEffect(() => {
    if (slides.length <= 1) {
      return;
    }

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
    <View style={[styles.container, {width}]}>
      <Animated.View
        style={[
          styles.banner,
          {
            height: bannerHeight,
            opacity: fadeAnim,
          },
        ]}>
        <ImageBackground
          source={currentSlide.image}
          style={styles.imageBackground}
          resizeMode="cover"
          imageStyle={styles.backgroundImage}
          onError={() => console.log('Banner image failed to load')}>
        </ImageBackground>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    margin: 0,
    padding: 0,
    backgroundColor: '#FFFFFF',
  },

  banner: {
    width: '100%',
    margin: 0,
    padding: 0,
    overflow: 'hidden',
    backgroundColor: '#F4F4F4',
  },

  imageBackground: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },

  backgroundImage: {
    width: '100%',
    height: '100%',
  },

  overlay: {
    width: '100%',
    height: '100%',
    paddingHorizontal: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },

  title: {
    color: '#777777',
    fontSize: 16,
    fontWeight: '600',
    fontStyle: 'italic',
    fontFamily: 'Georgia',
    textAlign: 'center',
    marginBottom: 5,
  },

  subtitle: {
    color: '#777777',
    fontSize: 8,
    fontWeight: '500',
    fontStyle: 'italic',
    fontFamily: 'Georgia',
    textAlign: 'center',
    lineHeight: 12,
    paddingHorizontal: 8,
  },
});

export default Banner;
