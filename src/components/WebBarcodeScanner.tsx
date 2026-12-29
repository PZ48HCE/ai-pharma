import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Animated,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BrowserMultiFormatReader } from '@zxing/browser';
import type { IScannerControls } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import { THEME } from '../styles/theme';
import { SupportedLanguage } from '../types/product';
import { UI_STRINGS } from '../i18n/uiStrings';

interface WebBarcodeScannerProps {
  isActive: boolean;
  isLoadingLookup: boolean;
  currentLanguage: SupportedLanguage;
  onScan: (barcode: string) => void;
  onOpenSimulator: () => void;
  onOpenManualEntry: () => void;
  onOpenLabelOcr: () => void;
}

interface NativeBarcodeDetectorCtor {
  new (options?: { formats?: string[] }): {
    detect: (source: unknown) => Promise<Array<{ rawValue?: string }>>;
  };
}

const QUICK_TEST_ITEMS = [
  { label: 'Salonpas Ae', code: '4987188100578', tag: 'OTC' },
  { label: 'Ohta’s Isan', code: '4987033409060', tag: 'GI' },
  { label: 'Oronine H', code: '4987351200425', tag: 'Skin' },
  { label: 'Seirogan', code: '4987110001614', tag: 'GI' },
  { label: 'Shiroi Koibito', code: '4956758001020', tag: 'Food' },
  { label: 'Tokyo Banana', code: '4534315000015', tag: 'Food' },
];

const SCAN_FORMATS = [
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
  BarcodeFormat.CODE_128,
  BarcodeFormat.CODE_39,
  BarcodeFormat.QR_CODE,
];

function playScanBeep(): void {
  try {
    const Win = window as unknown as {
      AudioContext?: new () => AudioContext;
      webkitAudioContext?: new () => AudioContext;
    };
    const AudioCtx = Win.AudioContext || Win.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 980;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      osc.stop();
      void ctx.close();
    }, 90);
  } catch {
    // ignore audio restrictions
  }
}

function buildZxingReader(): BrowserMultiFormatReader {
  const hints = new Map<DecodeHintType, unknown>();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, SCAN_FORMATS);
  hints.set(DecodeHintType.TRY_HARDER, true);
  return new BrowserMultiFormatReader(hints, {
    delayBetweenScanAttempts: 180,
    delayBetweenScanSuccess: 1200,
  });
}

export const WebBarcodeScanner: React.FC<WebBarcodeScannerProps> = ({
  isActive,
  isLoadingLookup,
  currentLanguage,
  onScan,
  onOpenSimulator,
  onOpenManualEntry,
  onOpenLabelOcr,
}) => {
  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'live' | 'unavailable'>('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [engineLabel, setEngineLabel] = useState<string>('ZXing + BarcodeDetector');
  const [detectedCode, setDetectedCode] = useState<string | null>(null);
  const [inlineJan, setInlineJan] = useState('');
  const [decodingPhoto, setDecodingPhoto] = useState(false);
  const [photoFeedback, setPhotoFeedback] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const scanLockedRef = useRef(false);
  const laserAnim = useRef(new Animated.Value(0)).current;

  const strings = UI_STRINGS[currentLanguage]?.scanner || UI_STRINGS.en.scanner;

  // Reset scan lock whenever scanner becomes active again (e.g., user closes ProductDetailModal)
  useEffect(() => {
    if (isActive) {
      scanLockedRef.current = false;
      setDetectedCode(null);
    }
  }, [isActive]);

  // Smooth royal gold scanning laser animation
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(laserAnim, { toValue: 184, duration: 1800, useNativeDriver: false }),
        Animated.timing(laserAnim, { toValue: 0, duration: 1800, useNativeDriver: false }),
      ])
    );
    if (isActive) anim.start();
    else anim.stop();
    return () => anim.stop();
  }, [isActive, laserAnim]);

  const stopCamera = useCallback(() => {
    if (nativeTimerRef.current) {
      clearInterval(nativeTimerRef.current);
      nativeTimerRef.current = null;
    }
    if (controlsRef.current) {
      try {
        controlsRef.current.stop();
      } catch {
        // ignore
      }
      controlsRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        try {
          track.stop();
        } catch {
          // ignore
        }
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const triggerDecodedBarcode = useCallback(
    (rawValue: string) => {
      const cleaned = rawValue.trim();
      if (!cleaned || scanLockedRef.current || !isActive || isLoadingLookup) return;
      scanLockedRef.current = true;
      setDetectedCode(cleaned);
      setPhotoFeedback(null);
      playScanBeep();
      onScan(cleaned);
      setTimeout(() => {
        scanLockedRef.current = false;
      }, 2200);
    },
    [isActive, isLoadingLookup, onScan]
  );

  const startLiveCamera = useCallback(
    async (targetFacing: 'environment' | 'user') => {
      stopCamera();
      setCameraError(null);
      setPhotoFeedback(null);

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraState('unavailable');
        setCameraError('Live webcam API is unavailable in this browser context. Use "Scan Barcode Photo" or enter a JAN below.');
        return;
      }

      setCameraState('starting');

      try {
        // Request sharp HD video so thin 1D JAN-13 bars stay legible
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: targetFacing },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }

        streamRef.current = stream;
        setCameraState('live');

        // Wait one animation frame for the <video> element to mount
        await new Promise((resolve) => setTimeout(resolve, 60));
        const videoEl = videoRef.current;
        if (!videoEl) return;

        videoEl.srcObject = stream;
        videoEl.setAttribute('playsinline', 'true');
        await videoEl.play().catch(() => {});

        // Engine 1: Hardware-accelerated native BarcodeDetector (Chrome / Edge / Safari macOS)
        const Win = window as unknown as { BarcodeDetector?: NativeBarcodeDetectorCtor };
        let hasNative = false;
        if (typeof Win.BarcodeDetector === 'function') {
          try {
            const detector = new Win.BarcodeDetector({
              formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code'],
            });
            hasNative = true;
            nativeTimerRef.current = setInterval(async () => {
              if (!videoRef.current || videoRef.current.readyState < 2 || scanLockedRef.current) return;
              try {
                const hits = await detector.detect(videoRef.current);
                if (hits && hits.length > 0 && hits[0].rawValue) {
                  triggerDecodedBarcode(hits[0].rawValue);
                }
              } catch {
                // ignore frame hiccup
              }
            }, 220);
          } catch {
            hasNative = false;
          }
        }

        // Engine 2: Universal ZXing Multi-Format 1D/2D Continuous Decoder
        const reader = buildZxingReader();
        setEngineLabel(hasNative ? 'Native Vision + ZXing Live' : 'ZXing 1D/2D Live');
        const controls = await reader.decodeFromStream(stream, videoEl, (result) => {
          if (result) {
            const text = result.getText();
            if (text) triggerDecodedBarcode(text);
          }
        });
        controlsRef.current = controls;
      } catch (err) {
        stopCamera();
        setCameraState('unavailable');
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraError('Camera permission was blocked. Allow camera access in your browser bar, or scan a barcode photo below.');
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraError('No webcam detected on this device. Upload a barcode photo, enter a JAN code, or tap a sample product below.');
        } else {
          setCameraError('Could not start live webcam. Upload a barcode photo or enter a JAN code below.');
        }
      }
    },
    [stopCamera, triggerDecodedBarcode]
  );

  // Stop webcam cleanly when leaving Scanner tab or unmounting
  useEffect(() => {
    if (!isActive) {
      stopCamera();
      setCameraState((prev) => (prev === 'live' || prev === 'starting' ? 'idle' : prev));
    }
    return () => stopCamera();
  }, [isActive, stopCamera]);

  const handleToggleCamera = () => {
    if (cameraState === 'live' || cameraState === 'starting') {
      stopCamera();
      setCameraState('idle');
    } else {
      void startLiveCamera(facing);
    }
  };

  const handleFlipCamera = () => {
    const nextFacing = facing === 'environment' ? 'user' : 'environment';
    setFacing(nextFacing);
    if (cameraState === 'live') {
      void startLiveCamera(nextFacing);
    }
  };

  const handlePhotoFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setDecodingPhoto(true);
    setPhotoFeedback(null);
    const objectUrl = URL.createObjectURL(file);

    try {
      let decoded: string | null = null;

      // Try Native BarcodeDetector on ImageBitmap first
      const Win = window as unknown as { BarcodeDetector?: NativeBarcodeDetectorCtor };
      if (typeof Win.BarcodeDetector === 'function' && typeof createImageBitmap === 'function') {
        try {
          const bitmap = await createImageBitmap(file);
          const detector = new Win.BarcodeDetector({
            formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code'],
          });
          const hits = await detector.detect(bitmap);
          if (hits?.[0]?.rawValue) decoded = hits[0].rawValue;
          bitmap.close();
        } catch {
          // fallback to ZXing below
        }
      }

      // Fallback to ZXing Image Decoder
      if (!decoded) {
        try {
          const reader = buildZxingReader();
          const res = await reader.decodeFromImageUrl(objectUrl);
          if (res?.getText()) decoded = res.getText();
        } catch {
          // not found
        }
      }

      if (decoded) {
        triggerDecodedBarcode(decoded);
      } else {
        setPhotoFeedback(
          'No barcode detected in that photo. Ensure the barcode bars are sharp and well-lit, or tap "Label OCR" to translate Japanese packaging text!'
        );
      }
    } finally {
      URL.revokeObjectURL(objectUrl);
      setDecodingPhoto(false);
    }
  };

  const handleInlineSubmit = () => {
    const cleaned = inlineJan.replace(/\s+/g, '').trim();
    if (!cleaned) return;
    setInlineJan('');
    setPhotoFeedback(null);
    onScan(cleaned);
  };

  const cornerColor = detectedCode ? THEME.colors.green : THEME.colors.gold;

  return (
    <View style={styles.container}>
      {/* Hidden native browser file picker for real barcode photo decoding */}
      {React.createElement('input', {
        ref: fileInputRef,
        type: 'file',
        accept: 'image/*',
        capture: 'environment',
        style: { display: 'none' },
        onChange: handlePhotoFileSelected,
      })}

      <ScrollView
        contentContainerStyle={styles.scrollBody}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Royal Status Strip */}
        <View style={styles.topStatusRow}>
          <View style={styles.enginePill}>
            <View
              style={[
                styles.liveDot,
                {
                  backgroundColor:
                    cameraState === 'live' ? THEME.colors.green : THEME.colors.gold,
                },
              ]}
            />
            <Text style={styles.enginePillText}>
              {cameraState === 'live'
                ? `LIVE SCANNER · ${engineLabel}`
                : 'AI PHARMA ROYAL SCANNER'}
            </Text>
          </View>

          {cameraState === 'live' && (
            <TouchableOpacity style={styles.flipBtn} onPress={handleFlipCamera}>
              <Ionicons name="camera-reverse-outline" size={15} color={THEME.colors.gold} />
              <Text style={styles.flipBtnText}>{strings.flip}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Scanner Viewport (Real Live Webcam Video + Royal Gold Reticle) */}
        <View style={styles.viewportCard}>
          {cameraState === 'live' ? (
            React.createElement('video', {
              ref: videoRef,
              autoPlay: true,
              playsInline: true,
              muted: true,
              style: {
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              },
            })
          ) : (
            <View style={styles.idleBackdrop}>
              <View style={styles.idleIconRing}>
                <Ionicons
                  name={cameraState === 'starting' ? 'videocam' : 'barcode-outline'}
                  size={44}
                  color={THEME.colors.gold}
                />
              </View>
              <Text style={styles.idleHeading}>
                {cameraState === 'starting'
                  ? 'Starting HD Barcode Camera...'
                  : 'Real-Time JAN / EAN / QR Scanner'}
              </Text>
              <Text style={styles.idleSub}>{strings.alignHint}</Text>
            </View>
          )}

          {/* Royal Gold Reticle Frame Overlay */}
          <View style={styles.reticleOverlay} pointerEvents="none">
            <View style={styles.reticleBox}>
              <View style={[styles.corner, styles.topLeft, { borderColor: cornerColor }]} />
              <View style={[styles.corner, styles.topRight, { borderColor: cornerColor }]} />
              <View style={[styles.corner, styles.bottomLeft, { borderColor: cornerColor }]} />
              <View style={[styles.corner, styles.bottomRight, { borderColor: cornerColor }]} />
              <Animated.View
                style={[
                  styles.laserLine,
                  {
                    backgroundColor: detectedCode ? THEME.colors.green : THEME.colors.gold,
                    transform: [{ translateY: laserAnim }],
                  },
                ]}
              />
            </View>
          </View>

          {/* Detected JAN Lock-On Pill */}
          {detectedCode && (
            <View style={styles.detectedToast}>
              <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.detectedToastText}>Scanned JAN {detectedCode}</Text>
            </View>
          )}

          {isLoadingLookup && (
            <View style={styles.lookupOverlayPill}>
              <ActivityIndicator size="small" color={THEME.colors.royalDeep} style={{ marginRight: 8 }} />
              <Text style={styles.lookupOverlayText}>Decoding & translating product...</Text>
            </View>
          )}
        </View>

        {/* Camera Error or Photo Feedback Notice */}
        {(cameraError || photoFeedback) && (
          <View style={styles.noticeBox}>
            <Ionicons name="information-circle" size={17} color={THEME.colors.gold} style={{ marginRight: 8, marginTop: 1 }} />
            <Text style={styles.noticeText}>{cameraError || photoFeedback}</Text>
          </View>
        )}

        {/* Primary Scanner Controls: Start/Stop Live Camera + Upload Barcode Photo */}
        <View style={styles.primaryActionsRow}>
          <TouchableOpacity
            style={[
              styles.liveCamBtn,
              cameraState === 'live' && styles.liveCamBtnStop,
            ]}
            onPress={handleToggleCamera}
            activeOpacity={0.85}
          >
            {cameraState === 'starting' ? (
              <ActivityIndicator size="small" color={THEME.colors.royalDeep} style={{ marginRight: 7 }} />
            ) : (
              <Ionicons
                name={cameraState === 'live' ? 'stop-circle-outline' : 'videocam'}
                size={18}
                color={cameraState === 'live' ? '#FFFFFF' : THEME.colors.royalDeep}
                style={{ marginRight: 7 }}
              />
            )}
            <Text
              style={[
                styles.liveCamBtnText,
                cameraState === 'live' && { color: '#FFFFFF' },
              ]}
            >
              {cameraState === 'live' ? 'Stop Camera' : 'Start Live Camera'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.photoScanBtn}
            onPress={() => fileInputRef.current?.click()}
            disabled={decodingPhoto}
            activeOpacity={0.85}
          >
            {decodingPhoto ? (
              <ActivityIndicator size="small" color={THEME.colors.gold} style={{ marginRight: 6 }} />
            ) : (
              <Ionicons name="image-outline" size={18} color={THEME.colors.gold} style={{ marginRight: 6 }} />
            )}
            <Text style={styles.photoScanBtnText}>
              {decodingPhoto ? 'Reading...' : 'Scan Photo'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Inline Instant JAN Input Bar (Scan any barcode without extra clicks!) */}
        <View style={styles.inlineJanCard}>
          <Text style={styles.inlineJanLabel}>Instant JAN / EAN Barcode Lookup</Text>
          <View style={styles.inlineJanRow}>
            <Ionicons name="barcode-outline" size={18} color={THEME.colors.gold} style={{ marginRight: 8 }} />
            <TextInput
              style={styles.inlineJanInput}
              value={inlineJan}
              onChangeText={setInlineJan}
              placeholder="Type or paste JAN (e.g. 4987188100578)..."
              placeholderTextColor="rgba(255,255,255,0.45)"
              keyboardType="number-pad"
              onSubmitEditing={handleInlineSubmit}
            />
            <TouchableOpacity
              style={[styles.inlineGoBtn, !inlineJan.trim() && { opacity: 0.45 }]}
              onPress={handleInlineSubmit}
              disabled={!inlineJan.trim()}
            >
              <Text style={styles.inlineGoBtnText}>Scan</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Secondary Tool Pills */}
        <View style={styles.toolsRow}>
          <TouchableOpacity style={styles.toolChip} onPress={onOpenLabelOcr}>
            <Ionicons name="document-text-outline" size={15} color={THEME.colors.gold} />
            <Text style={styles.toolChipText}>{strings.labelOcr}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.toolChip} onPress={onOpenSimulator}>
            <Ionicons name="sparkles-outline" size={15} color={THEME.colors.gold} />
            <Text style={styles.toolChipText}>{strings.sampleCodes}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.toolChip} onPress={onOpenManualEntry}>
            <Ionicons name="keypad-outline" size={15} color={THEME.colors.gold} />
            <Text style={styles.toolChipText}>{strings.manualEntry}</Text>
          </TouchableOpacity>
        </View>

        {/* 1-Tap Quick-Scan Real Japanese Medicine & Food Shelf */}
        <View style={styles.quickShelfHeader}>
          <Text style={styles.quickShelfTitle}>1-Tap Test Scan (Real Japanese JANs)</Text>
          <TouchableOpacity onPress={onOpenSimulator}>
            <Text style={styles.quickShelfMore}>All 53 →</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickShelfRow}
        >
          {QUICK_TEST_ITEMS.map((item) => (
            <TouchableOpacity
              key={item.code}
              style={styles.quickChip}
              onPress={() => onScan(item.code)}
              activeOpacity={0.82}
            >
              <View style={styles.quickChipTag}>
                <Text style={styles.quickChipTagText}>{item.tag}</Text>
              </View>
              <Text style={styles.quickChipName}>{item.label}</Text>
              <Text style={styles.quickChipCode}>{item.code}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.footerHint}>{strings.supportedFormats}</Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.royalDeep,
  },
  scrollBody: {
    padding: THEME.spacing.lg,
    paddingBottom: 36,
  },
  topStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  enginePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(212,175,55,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.45)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: THEME.borderRadius.round,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 6,
  },
  enginePillText: {
    color: THEME.colors.goldLight,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  flipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.35)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: THEME.borderRadius.round,
  },
  flipBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  viewportCard: {
    position: 'relative',
    width: '100%',
    height: 256,
    borderRadius: THEME.borderRadius.xl,
    overflow: 'hidden',
    backgroundColor: '#132257',
    borderWidth: 1.5,
    borderColor: 'rgba(212,175,55,0.55)',
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idleBackdrop: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  idleIconRing: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(212,175,55,0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(212,175,55,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  idleHeading: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  idleSub: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
  },
  reticleOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reticleBox: {
    width: 248,
    height: 190,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 26,
    height: 26,
  },
  topLeft: { top: 0, left: 0, borderTopWidth: 3.5, borderLeftWidth: 3.5, borderTopLeftRadius: 8 },
  topRight: { top: 0, right: 0, borderTopWidth: 3.5, borderRightWidth: 3.5, borderTopRightRadius: 8 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 3.5, borderLeftWidth: 3.5, borderBottomLeftRadius: 8 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 3.5, borderRightWidth: 3.5, borderBottomRightRadius: 8 },
  laserLine: {
    position: 'absolute',
    left: 10,
    right: 10,
    height: 2.5,
    borderRadius: 2,
    opacity: 0.92,
  },
  detectedToast: {
    position: 'absolute',
    top: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.greenDark,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: THEME.borderRadius.round,
    borderWidth: 1,
    borderColor: '#6EE7B7',
  },
  detectedToastText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  lookupOverlayPill: {
    position: 'absolute',
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.gold,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: THEME.borderRadius.round,
  },
  lookupOverlayText: { color: THEME.colors.royalDeep, fontSize: 12, fontWeight: '800' },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(212,175,55,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.4)',
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  noticeText: { flex: 1, color: '#FEF3C7', fontSize: 11, lineHeight: 16, fontWeight: '600' },
  primaryActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  liveCamBtn: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.colors.gold,
    paddingVertical: 13,
    borderRadius: THEME.borderRadius.round,
  },
  liveCamBtnStop: {
    backgroundColor: THEME.colors.danger,
  },
  liveCamBtnText: {
    color: THEME.colors.royalDeep,
    fontSize: 13,
    fontWeight: '900',
  },
  photoScanBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1B2D6E',
    borderWidth: 1.5,
    borderColor: THEME.colors.gold,
    paddingVertical: 13,
    borderRadius: THEME.borderRadius.round,
  },
  photoScanBtnText: {
    color: THEME.colors.goldLight,
    fontSize: 13,
    fontWeight: '800',
  },
  inlineJanCard: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: THEME.borderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.28)',
    padding: 12,
    marginBottom: 12,
  },
  inlineJanLabel: {
    color: THEME.colors.goldLight,
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  inlineJanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(13,23,58,0.85)',
    borderRadius: THEME.borderRadius.round,
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.35)',
    paddingLeft: 12,
    paddingRight: 5,
    paddingVertical: 4,
  },
  inlineJanInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 6,
  },
  inlineGoBtn: {
    backgroundColor: THEME.colors.gold,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: THEME.borderRadius.round,
  },
  inlineGoBtnText: {
    color: THEME.colors.royalDeep,
    fontSize: 12,
    fontWeight: '900',
  },
  toolsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  toolChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    paddingVertical: 10,
    borderRadius: THEME.borderRadius.md,
  },
  toolChipText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  quickShelfHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickShelfTitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    fontWeight: '800',
  },
  quickShelfMore: {
    color: THEME.colors.gold,
    fontSize: 11,
    fontWeight: '800',
  },
  quickShelfRow: {
    gap: 8,
    paddingBottom: 12,
  },
  quickChip: {
    backgroundColor: '#182761',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.4)',
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 8,
    minWidth: 116,
  },
  quickChipTag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(212,175,55,0.2)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    marginBottom: 3,
  },
  quickChipTagText: { color: THEME.colors.gold, fontSize: 9, fontWeight: '800' },
  quickChipName: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  quickChipCode: { color: 'rgba(255,255,255,0.6)', fontSize: 10, marginTop: 1 },
  footerHint: {
    textAlign: 'center',
    color: 'rgba(255,255,255,0.55)',
    fontSize: 10,
    marginTop: 4,
  },
});
