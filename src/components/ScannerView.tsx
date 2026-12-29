import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '../styles/theme';
import { SupportedLanguage } from '../types/product';
import { UI_STRINGS } from '../i18n/uiStrings';
import { WebBarcodeScanner } from './WebBarcodeScanner';

interface ScannerViewProps {
  onScan: (barcode: string) => void;
  onOpenSimulator: () => void;
  onOpenManualEntry: () => void;
  onOpenLabelOcr: () => void;
  isActive: boolean;
  isLoadingLookup: boolean;
  currentLanguage: SupportedLanguage;
}

const { width } = Dimensions.get('window');
const SCAN_BOX_SIZE = Math.min(width * 0.72, 290);

export const ScannerView: React.FC<ScannerViewProps> = ({
  onScan,
  onOpenSimulator,
  onOpenManualEntry,
  onOpenLabelOcr,
  isActive,
  isLoadingLookup,
  currentLanguage,
}) => {
  // On Web, use our real dual-engine browser barcode scanner (Native BarcodeDetector + ZXing + Photo Decoder)
  if (Platform.OS === 'web') {
    return (
      <WebBarcodeScanner
        isActive={isActive}
        isLoadingLookup={isLoadingLookup}
        currentLanguage={currentLanguage}
        onScan={onScan}
        onOpenSimulator={onOpenSimulator}
        onOpenManualEntry={onOpenManualEntry}
        onOpenLabelOcr={onOpenLabelOcr}
      />
    );
  }

  return (
    <NativeBarcodeScanner
      isActive={isActive}
      isLoadingLookup={isLoadingLookup}
      currentLanguage={currentLanguage}
      onScan={onScan}
      onOpenSimulator={onOpenSimulator}
      onOpenManualEntry={onOpenManualEntry}
      onOpenLabelOcr={onOpenLabelOcr}
    />
  );
};

const NativeBarcodeScanner: React.FC<ScannerViewProps> = ({
  onScan,
  onOpenSimulator,
  onOpenManualEntry,
  onOpenLabelOcr,
  isActive,
  isLoadingLookup,
  currentLanguage,
}) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [isTorchOn, setIsTorchOn] = useState(false);
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [isScanningCooldown, setIsScanningCooldown] = useState(false);
  const [lastScanned, setLastScanned] = useState<string | null>(null);

  const strings = UI_STRINGS[currentLanguage]?.scanner || UI_STRINGS.en.scanner;
  const laserAnim = useRef(new Animated.Value(0)).current;
  const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Immediately re-arm native scanner when returning from ProductDetailModal
  useEffect(() => {
    if (isActive) {
      setIsScanningCooldown(false);
      setLastScanned(null);
    }
    return () => {
      if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
    };
  }, [isActive]);

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(laserAnim, {
          toValue: SCAN_BOX_SIZE - 6,
          duration: 1900,
          useNativeDriver: true,
        }),
        Animated.timing(laserAnim, {
          toValue: 0,
          duration: 1900,
          useNativeDriver: true,
        }),
      ])
    );

    if (isActive) animation.start();
    else animation.stop();
    return () => animation.stop();
  }, [isActive, laserAnim]);

  const handleBarcodeScanned = ({ data }: { data: string; type: string }) => {
    const cleaned = data?.trim();
    if (!cleaned || isScanningCooldown || !isActive || isLoadingLookup) return;
    setIsScanningCooldown(true);
    setLastScanned(cleaned);
    onScan(cleaned);
    if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
    cooldownTimerRef.current = setTimeout(() => {
      setIsScanningCooldown(false);
    }, 2000);
  };

  if (!permission) {
    return (
      <View style={styles.permissionContainer}>
        <ActivityIndicator size="large" color={THEME.colors.primary} />
        <Text style={styles.permissionText}>Loading camera status...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <View style={styles.permissionIconBadge}>
          <Ionicons name="camera-outline" size={44} color={THEME.colors.gold} />
        </View>
        <Text style={styles.permissionTitle}>Camera Access Required</Text>
        <Text style={styles.permissionSub}>
          AI Pharma uses your camera to scan barcodes on Japanese OTC medicines, foods, snacks, and cosmetics.
        </Text>
        <TouchableOpacity style={styles.grantButton} onPress={requestPermission} activeOpacity={0.85}>
          <Text style={styles.grantButtonText}>Grant Camera Access</Text>
        </TouchableOpacity>

        <View style={styles.altActionsRow}>
          <TouchableOpacity style={styles.altPill} onPress={onOpenManualEntry}>
            <Ionicons name="keypad-outline" size={16} color={THEME.colors.primaryDark} />
            <Text style={styles.altPillText}>{strings.manualEntry}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.altPill} onPress={onOpenLabelOcr}>
            <Ionicons name="document-text-outline" size={16} color={THEME.colors.primaryDark} />
            <Text style={styles.altPillText}>{strings.labelOcr}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.altPill} onPress={onOpenSimulator}>
            <Ionicons name="sparkles" size={16} color={THEME.colors.goldDark} />
            <Text style={styles.altPillText}>{strings.sampleCodes}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const reticleColor = lastScanned ? THEME.colors.green : THEME.colors.gold;

  return (
    <View style={styles.container}>
      {isActive ? (
        <CameraView
          style={StyleSheet.absoluteFillObject}
          facing={facing}
          enableTorch={isTorchOn}
          barcodeScannerSettings={{
            barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'qr', 'code128', 'code39', 'itf14', 'codabar'],
          }}
          onBarcodeScanned={isScanningCooldown ? undefined : handleBarcodeScanned}
        />
      ) : (
        <View style={[StyleSheet.absoluteFillObject, { backgroundColor: THEME.colors.royalDeep }]} />
      )}

      <View style={styles.overlayContainer}>
        <View style={styles.topMask}>
          <View style={styles.guidancePill}>
            {isLoadingLookup ? (
              <ActivityIndicator size="small" color={THEME.colors.gold} style={{ marginRight: 8 }} />
            ) : (
              <Ionicons
                name={lastScanned ? 'checkmark-circle' : 'scan-outline'}
                size={16}
                color={lastScanned ? THEME.colors.green : THEME.colors.gold}
                style={{ marginRight: 6 }}
              />
            )}
            <Text style={styles.guidanceText}>
              {isLoadingLookup
                ? 'Decoding & translating...'
                : lastScanned
                  ? `Scanned JAN ${lastScanned}`
                  : strings.alignHint}
            </Text>
          </View>
        </View>

        <View style={styles.centerRow}>
          <View style={styles.sideMask} />
          <View style={styles.reticleBox}>
            <View style={[styles.corner, styles.topLeft, { borderColor: reticleColor }]} />
            <View style={[styles.corner, styles.topRight, { borderColor: reticleColor }]} />
            <View style={[styles.corner, styles.bottomLeft, { borderColor: reticleColor }]} />
            <View style={[styles.corner, styles.bottomRight, { borderColor: reticleColor }]} />
            <Animated.View
              style={[
                styles.laserLine,
                { backgroundColor: reticleColor, transform: [{ translateY: laserAnim }] },
              ]}
            />
          </View>
          <View style={styles.sideMask} />
        </View>

        <View style={styles.bottomMask}>
          <View style={styles.modeRow}>
            <TouchableOpacity style={styles.modePill} onPress={onOpenManualEntry}>
              <Ionicons name="keypad-outline" size={15} color={THEME.colors.goldLight} style={{ marginRight: 5 }} />
              <Text style={styles.modePillText}>{strings.manualEntry}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.modePill, styles.modePillOcr]} onPress={onOpenLabelOcr}>
              <Ionicons name="camera-outline" size={15} color="#FFFFFF" style={{ marginRight: 5 }} />
              <Text style={styles.modePillText}>{strings.labelOcr}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.modePill, styles.modePillGold]} onPress={onOpenSimulator}>
              <Ionicons name="sparkles" size={15} color={THEME.colors.royalDeep} style={{ marginRight: 5 }} />
              <Text style={[styles.modePillText, { color: THEME.colors.royalDeep }]}>{strings.sampleCodes}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.controlsRow}>
            <TouchableOpacity
              style={[styles.controlButton, isTorchOn && styles.controlButtonActive]}
              onPress={() => setIsTorchOn(!isTorchOn)}
              activeOpacity={0.75}
            >
              <Ionicons
                name={isTorchOn ? 'flash' : 'flash-off-outline'}
                size={20}
                color={isTorchOn ? THEME.colors.royalDeep : THEME.colors.gold}
              />
              <Text style={[styles.controlText, isTorchOn && { color: THEME.colors.royalDeep }]}>
                {isTorchOn ? strings.flashOn : strings.flash}
              </Text>
            </TouchableOpacity>

            <Text style={styles.footerHint}>{strings.supportedFormats}</Text>

            <TouchableOpacity
              style={styles.controlButton}
              onPress={() => setFacing(facing === 'back' ? 'front' : 'back')}
              activeOpacity={0.75}
            >
              <Ionicons name="camera-reverse-outline" size={20} color={THEME.colors.gold} />
              <Text style={styles.controlText}>{strings.flip}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.colors.royalDeep },
  permissionContainer: {
    flex: 1,
    backgroundColor: THEME.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: THEME.spacing.xl,
  },
  permissionIconBadge: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: THEME.colors.primaryDark,
    borderWidth: 2,
    borderColor: THEME.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: THEME.spacing.lg,
  },
  permissionTitle: { fontSize: 20, fontWeight: '800', color: THEME.colors.textMain, marginBottom: THEME.spacing.sm, textAlign: 'center' },
  permissionSub: { fontSize: 14, color: THEME.colors.textMuted, textAlign: 'center', lineHeight: 20, marginBottom: THEME.spacing.xl },
  permissionText: { marginTop: THEME.spacing.md, fontSize: 14, color: THEME.colors.textMuted },
  grantButton: {
    backgroundColor: THEME.colors.primaryDark,
    borderWidth: 1.5,
    borderColor: THEME.colors.gold,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: THEME.borderRadius.round,
    width: '100%',
    alignItems: 'center',
  },
  grantButtonText: { color: THEME.colors.goldLight, fontSize: 15, fontWeight: '800' },
  altActionsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: THEME.spacing.lg },
  altPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: THEME.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.borderRadius.round,
    gap: 5,
  },
  altPillText: { color: THEME.colors.primaryDark, fontSize: 12, fontWeight: '700' },
  overlayContainer: { ...StyleSheet.absoluteFillObject },
  topMask: { flex: 0.9, backgroundColor: 'rgba(13, 23, 58, 0.68)', alignItems: 'center', justifyContent: 'center' },
  guidancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(13, 23, 58, 0.85)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: THEME.borderRadius.round,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.55)',
  },
  guidanceText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  centerRow: { height: SCAN_BOX_SIZE, flexDirection: 'row' },
  sideMask: { flex: 1, backgroundColor: 'rgba(13, 23, 58, 0.68)' },
  reticleBox: { width: SCAN_BOX_SIZE, height: SCAN_BOX_SIZE, position: 'relative' },
  corner: { position: 'absolute', width: 30, height: 30, borderColor: THEME.colors.gold },
  topLeft: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 8 },
  topRight: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 8 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 8 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 8 },
  laserLine: {
    position: 'absolute',
    left: 10,
    right: 10,
    height: 2.5,
    backgroundColor: THEME.colors.gold,
    shadowColor: THEME.colors.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.95,
    shadowRadius: 8,
    elevation: 4,
  },
  bottomMask: {
    flex: 1.35,
    backgroundColor: 'rgba(13, 23, 58, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: THEME.spacing.md,
  },
  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: THEME.borderRadius.round,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.35)',
  },
  modePillOcr: { backgroundColor: THEME.colors.coral, borderColor: 'rgba(255,255,255,0.2)' },
  modePillGold: { backgroundColor: THEME.colors.gold, borderColor: 'transparent' },
  modePillText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: THEME.spacing.sm,
  },
  controlButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
  },
  controlButtonActive: { backgroundColor: THEME.colors.gold, borderColor: THEME.colors.gold },
  controlText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700', marginTop: 2 },
  footerHint: {
    flex: 1,
    textAlign: 'center',
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 11,
    marginTop: 10,
    paddingHorizontal: 8,
  },
});
