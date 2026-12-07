
declare module 'react-native-vector-icons/Feather' {
  import { ComponentType } from 'react';
  import { TextProps } from 'react-native';

  type FeatherIconProps = TextProps & {
    name: string;
    size?: number;
    color?: string;
  };

  const Feather: ComponentType<FeatherIconProps>;
  export default Feather;
}
