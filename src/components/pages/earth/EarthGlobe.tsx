import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { dragonTheme } from '@/constants/dragon-theme';
import { useAppStore } from '@/store/useAppStore';
import { Image } from 'expo-image';

export function EarthGlobe({ size }: { size: number }) {
	const minimal = useAppStore(state => state.noSpritesMode);
	return minimal ? <ShellIcon name="earth" color={dragonTheme.colors.blue} size={size} /> :
		<Image accessible={false} source={require('@/assets/images/world/earth.png')} contentFit="contain" style={{ width: size, height: size }} />;
}
