import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getPalette } from '../styles/theme';
import { AppThemeMode, ArcadeState, LoyaltyVoucher } from '../types/product';

interface HealthArcadeModalProps {
  visible: boolean;
  onClose: () => void;
  themeMode: AppThemeMode;
  arcadeState: ArcadeState;
  onUpdateArcade: (next: ArcadeState) => void;
  onScanVoucherCode?: (code: string) => void;
}

type ArcadeTab = 'roulette' | 'tictactoe' | 'memory' | 'vouchers';

const ROULETTE_PRIZES = [
  { label: '+10 P', points: 10, color: '#1E3A8A', icon: 'ribbon-outline' },
  { label: '+25 P', points: 25, color: '#0F6D52', icon: 'leaf-outline' },
  { label: '+50 P', points: 50, color: '#7B245D', icon: 'gift-outline' },
  { label: '+100 P', points: 100, color: '#C9961A', icon: 'trophy-outline' },
  { label: '+200 P JACKPOT!', points: 200, color: '#BE123C', icon: 'sparkles' },
  { label: '+15 P Bonus', points: 15, color: '#0F5C5C', icon: 'star-outline' },
];

const MEMORY_ICONS: Array<{ key: string; icon: keyof typeof Ionicons.glyphMap; color: string }> = [
  { key: 'medkit', icon: 'medkit', color: '#0F6D52' },
  { key: 'heart', icon: 'heart', color: '#BE123C' },
  { key: 'thermometer', icon: 'thermometer', color: '#C9961A' },
  { key: 'bandage', icon: 'bandage', color: '#1E3A8A' },
  { key: 'water', icon: 'water', color: '#0F5C5C' },
  { key: 'fitness', icon: 'fitness', color: '#7B245D' },
];

function createMemoryDeck() {
  const doubled = [...MEMORY_ICONS, ...MEMORY_ICONS].map((item, idx) => ({
    uid: `${item.key}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    ...item,
    matched: false,
  }));
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

function checkWinner(board: Array<'X' | 'O' | null>): 'X' | 'O' | 'DRAW' | null {
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  for (const [a, b, c] of lines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return board.every(Boolean) ? 'DRAW' : null;
}

export const HealthArcadeModal: React.FC<HealthArcadeModalProps> = ({
  visible,
  onClose,
  themeMode,
  arcadeState,
  onUpdateArcade,
  onScanVoucherCode,
}) => {
  const palette = getPalette(themeMode);
  const [activeTab, setActiveTab] = useState<ArcadeTab>('roulette');

  // Roulette state
  const [isSpinning, setIsSpinning] = useState(false);
  const [lastPrizeIdx, setLastPrizeIdx] = useState<number | null>(null);
  const [rouletteMsg, setRouletteMsg] = useState('Spin the Lucky Clover Wheel up to 3 times daily!');

  // Tic-Tac-Toe state
  const [board, setBoard] = useState<Array<'X' | 'O' | null>>(Array(9).fill(null));
  const [tttStatus, setTttStatus] = useState('Your turn! Place 💊 to defeat Virus 🦠 (+40 P win)');

  // Memory Match state
  const [deck, setDeck] = useState(() => createMemoryDeck());
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [memoryMoves, setMemoryMoves] = useState(0);
  const [memoryWon, setMemoryWon] = useState(false);

  const [voucherNotice, setVoucherNotice] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const spinsUsed = arcadeState.rouletteLastDate === today ? arcadeState.rouletteSpinsToday : 0;
  const spinsRemaining = Math.max(0, 3 - spinsUsed);

  const awardPoints = (delta: number, isWin = false) => {
    onUpdateArcade({
      ...arcadeState,
      points: Math.max(0, arcadeState.points + delta),
      totalGamesWon: arcadeState.totalGamesWon + (isWin ? 1 : 0),
    });
  };

  // --- LUCKY CLOVER ROULETTE ---
  const handleSpin = () => {
    if (isSpinning || spinsRemaining <= 0) return;
    setIsSpinning(true);
    setRouletteMsg('Spinning Lucky Clover Wheel...');
    setTimeout(() => {
      const idx = Math.floor(Math.random() * ROULETTE_PRIZES.length);
      const prize = ROULETTE_PRIZES[idx];
      setLastPrizeIdx(idx);
      setIsSpinning(false);
      setRouletteMsg(`Won ${prize.label}! Added to your AI Pharma Loyalty Balance.`);
      onUpdateArcade({
        ...arcadeState,
        points: arcadeState.points + prize.points,
        rouletteSpinsToday: spinsUsed + 1,
        rouletteLastDate: today,
        totalGamesWon: arcadeState.totalGamesWon + 1,
      });
    }, 650);
  };

  // --- DOCTOR'S TIC-TAC-TOE ---
  const handleCellPress = (index: number) => {
    if (board[index] || checkWinner(board)) return;
    const next = [...board];
    next[index] = 'X';
    const res1 = checkWinner(next);
    if (res1 === 'X') {
      setBoard(next);
      setTttStatus('Victory! Doctor 💊 cured the board — earned +40 P!');
      awardPoints(40, true);
      return;
    }
    if (res1 === 'DRAW') {
      setBoard(next);
      setTttStatus('Draw! Earned +10 P participation bonus.');
      awardPoints(10, false);
      return;
    }
    // Simple AI opponent move ('O')
    const empties = next.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
    if (empties.length > 0) {
      const botIdx = empties[Math.floor(Math.random() * empties.length)];
      next[botIdx] = 'O';
      const res2 = checkWinner(next);
      if (res2 === 'O') {
        setBoard(next);
        setTttStatus('Virus 🦠 won this round! Tap Reset to rematch.');
        return;
      }
      if (res2 === 'DRAW') {
        setBoard(next);
        setTttStatus('Draw! Earned +10 P.');
        awardPoints(10, false);
        return;
      }
    }
    setBoard(next);
    setTttStatus('Your turn! Place 💊 to get 3 in a row.');
  };

  const resetTtt = () => {
    setBoard(Array(9).fill(null));
    setTttStatus('Your turn! Place 💊 to defeat Virus 🦠 (+40 P win)');
  };

  // --- MEDICAL MEMORY MATCH ---
  const handleFlipCard = (idx: number) => {
    if (memoryWon || flippedIndices.length >= 2 || flippedIndices.includes(idx) || deck[idx].matched) {
      return;
    }
    const nextFlipped = [...flippedIndices, idx];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      setMemoryMoves((m) => m + 1);
      const [first, second] = nextFlipped;
      if (deck[first].key === deck[second].key) {
        const nextDeck = deck.map((c, i) => (i === first || i === second ? { ...c, matched: true } : c));
        setDeck(nextDeck);
        setFlippedIndices([]);
        if (nextDeck.every((c) => c.matched)) {
          setMemoryWon(true);
          awardPoints(60, true);
        }
      } else {
        setTimeout(() => setFlippedIndices([]), 600);
      }
    }
  };

  const resetMemory = () => {
    setDeck(createMemoryDeck());
    setFlippedIndices([]);
    setMemoryMoves(0);
    setMemoryWon(false);
  };

  // --- REDEEM CASHIER VOUCHERS ---
  const handleRedeemVoucher = (title: string, discountLabel: string, cost: number, prefix: string) => {
    if (arcadeState.points < cost) {
      setVoucherNotice(`Need ${cost} P (you have ${arcadeState.points} P). Play Roulette or Games to earn more!`);
      return;
    }
    const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
    const code = `${prefix}-${rand}`;
    const now = new Date();
    const exp = new Date(now.getTime() + 30 * 24 * 3600 * 1000);
    const voucher: LoyaltyVoucher = {
      id: `vch-${Date.now()}`,
      code,
      title,
      discountLabel,
      costPoints: cost,
      redeemedAt: now.toISOString().slice(0, 10),
      expiresAt: exp.toISOString().slice(0, 10),
      used: false,
    };
    onUpdateArcade({
      ...arcadeState,
      points: arcadeState.points - cost,
      vouchers: [voucher, ...arcadeState.vouchers],
    });
    setVoucherNotice(`Unlocked ${code}! Show at partner pharmacy cashier or scan it in AI Pharma.`);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: palette.background }]}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: palette.primaryDark, borderBottomColor: palette.gold }]}>
          <View style={styles.headerLeft}>
            <View style={[styles.iconBadge, { backgroundColor: palette.gold }]}>
              <Ionicons name="game-controller" size={20} color={palette.royalDeep} />
            </View>
            <View>
              <Text style={styles.headerTitle}>AI Pharma Health Arcade</Text>
              <Text style={styles.headerSub}>Earn Loyalty Points & Cashier Vouchers</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Ionicons name="close" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Points Bar */}
        <View style={[styles.pointsBar, { backgroundColor: palette.card, borderBottomColor: palette.border }]}>
          <View style={styles.pointsStat}>
            <Ionicons name="sparkles" size={18} color={palette.gold} />
            <Text style={[styles.pointsValue, { color: palette.textMain }]}>{arcadeState.points} P</Text>
            <Text style={[styles.pointsLabel, { color: palette.textMuted }]}>Loyalty Balance</Text>
          </View>
          <View style={styles.pointsDivider} />
          <View style={styles.pointsStat}>
            <Ionicons name="ticket-outline" size={18} color={palette.coral} />
            <Text style={[styles.pointsValue, { color: palette.textMain }]}>{arcadeState.vouchers.length}</Text>
            <Text style={[styles.pointsLabel, { color: palette.textMuted }]}>Vouchers</Text>
          </View>
          <View style={styles.pointsDivider} />
          <View style={styles.pointsStat}>
            <Ionicons name="trophy-outline" size={18} color={palette.greenDark} />
            <Text style={[styles.pointsValue, { color: palette.textMain }]}>{arcadeState.totalGamesWon}</Text>
            <Text style={[styles.pointsLabel, { color: palette.textMuted }]}>Wins</Text>
          </View>
        </View>

        {/* Sub-Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabBar} contentContainerStyle={styles.tabBarContent}>
          {[
            { id: 'roulette' as const, label: 'Clover Roulette', icon: 'aperture-outline' },
            { id: 'tictactoe' as const, label: 'Doctor Tic-Tac-Toe', icon: 'grid-outline' },
            { id: 'memory' as const, label: 'Med Memory', icon: 'albums-outline' },
            { id: 'vouchers' as const, label: `Vouchers (${arcadeState.vouchers.length})`, icon: 'barcode-outline' },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[
                  styles.tabPill,
                  {
                    backgroundColor: active ? palette.primaryDark : palette.card,
                    borderColor: active ? palette.gold : palette.border,
                  },
                ]}
                onPress={() => setActiveTab(tab.id)}
              >
                <Ionicons
                  name={tab.icon as keyof typeof Ionicons.glyphMap}
                  size={15}
                  color={active ? palette.gold : palette.textMuted}
                />
                <Text style={[styles.tabText, { color: active ? '#FFFFFF' : palette.textMain }]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 36 }}>
          {/* TAB 1: LUCKY CLOVER ROULETTE */}
          {activeTab === 'roulette' && (
            <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <Text style={[styles.cardTitle, { color: palette.textMain }]}>🍀 Lucky Clover Roulette</Text>
              <Text style={[styles.cardSub, { color: palette.textMuted }]}>
                Daily Spins Remaining: {spinsRemaining} / 3
              </Text>

              <View style={styles.prizeGrid}>
                {ROULETTE_PRIZES.map((p, idx) => {
                  const isWinner = lastPrizeIdx === idx;
                  return (
                    <View
                      key={p.label}
                      style={[
                        styles.prizeTile,
                        {
                          backgroundColor: isWinner ? palette.gold : p.color,
                          borderColor: isWinner ? '#FFFFFF' : 'rgba(255,255,255,0.2)',
                        },
                      ]}
                    >
                      <Ionicons
                        name={p.icon as keyof typeof Ionicons.glyphMap}
                        size={20}
                        color={isWinner ? palette.royalDeep : '#FFFFFF'}
                      />
                      <Text style={[styles.prizeLabel, { color: isWinner ? palette.royalDeep : '#FFFFFF' }]}>
                        {p.label}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <Text style={[styles.statusMsg, { color: palette.textMain }]}>{rouletteMsg}</Text>

              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  {
                    backgroundColor: spinsRemaining > 0 ? palette.primaryDark : palette.border,
                    borderColor: palette.gold,
                  },
                ]}
                onPress={handleSpin}
                disabled={isSpinning || spinsRemaining <= 0}
              >
                <Ionicons name="sparkles" size={18} color={palette.gold} />
                <Text style={styles.primaryBtnText}>
                  {isSpinning
                    ? 'Spinning...'
                    : spinsRemaining > 0
                      ? `Spin Lucky Wheel (${spinsRemaining} left)`
                      : 'Come back tomorrow for 3 fresh spins!'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* TAB 2: DOCTOR'S TIC-TAC-TOE */}
          {activeTab === 'tictactoe' && (
            <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <Text style={[styles.cardTitle, { color: palette.textMain }]}>💊 Doctor&apos;s Tic-Tac-Toe</Text>
              <Text style={[styles.cardSub, { color: palette.textMuted }]}>{tttStatus}</Text>

              <View style={styles.tttGrid}>
                {board.map((cell, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={[
                      styles.tttCell,
                      { backgroundColor: palette.background, borderColor: palette.border },
                    ]}
                    onPress={() => handleCellPress(idx)}
                  >
                    <Text style={styles.tttSymbol}>
                      {cell === 'X' ? '💊' : cell === 'O' ? '🦠' : ''}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: palette.primaryDark, borderColor: palette.gold }]}
                onPress={resetTtt}
              >
                <Ionicons name="refresh" size={17} color={palette.gold} />
                <Text style={styles.primaryBtnText}>New Match</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* TAB 3: MEDICAL MEMORY MATCH */}
          {activeTab === 'memory' && (
            <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <Text style={[styles.cardTitle, { color: palette.textMain }]}>🧠 Medical Memory Match</Text>
              <Text style={[styles.cardSub, { color: palette.textMuted }]}>
                {memoryWon
                  ? `Completed in ${memoryMoves} moves! Earned +60 P!`
                  : `Match all 6 medical pairs to earn +60 P · Moves: ${memoryMoves}`}
              </Text>

              <View style={styles.memoryGrid}>
                {deck.map((card, idx) => {
                  const revealed = card.matched || flippedIndices.includes(idx);
                  return (
                    <TouchableOpacity
                      key={card.uid}
                      style={[
                        styles.memoryCard,
                        {
                          backgroundColor: revealed ? palette.background : palette.primaryDark,
                          borderColor: card.matched ? palette.greenDark : palette.gold,
                        },
                      ]}
                      onPress={() => handleFlipCard(idx)}
                    >
                      {revealed ? (
                        <Ionicons name={card.icon} size={26} color={card.color} />
                      ) : (
                        <Ionicons name="help" size={24} color={palette.gold} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: palette.primaryDark, borderColor: palette.gold }]}
                onPress={resetMemory}
              >
                <Ionicons name="shuffle" size={17} color={palette.gold} />
                <Text style={styles.primaryBtnText}>Shuffle New Board</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* TAB 4: REDEEMABLE CASHIER BARCODE VOUCHERS */}
          {activeTab === 'vouchers' && (
            <View style={{ gap: 14 }}>
              <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
                <Text style={[styles.cardTitle, { color: palette.textMain }]}>🎟️ Redeem Loyalty Vouchers</Text>
                <Text style={[styles.cardSub, { color: palette.textMuted }]}>
                  Convert your Loyalty Points into scannable partner pharmacy cashier vouchers.
                </Text>
                {voucherNotice && (
                  <View style={[styles.noticeBox, { backgroundColor: palette.goldLight, borderColor: palette.gold }]}>
                    <Text style={[styles.noticeText, { color: palette.textMain }]}>{voucherNotice}</Text>
                  </View>
                )}

                <View style={{ gap: 10, marginTop: 10 }}>
                  <View style={[styles.offerRow, { backgroundColor: palette.background, borderColor: palette.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.offerTitle, { color: palette.textMain }]}>
                        10% Extra OFF Pharmacy Voucher
                      </Text>
                      <Text style={[styles.offerMeta, { color: palette.textMuted }]}>
                        Valid 30 days · Works at partner OTC counters
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.redeemBtn, { backgroundColor: palette.primaryDark, borderColor: palette.gold }]}
                      onPress={() =>
                        handleRedeemVoucher('10% OFF Pharmacy Reward', '10% EXTRA OFF', 150, 'AIPHARMA10')
                      }
                    >
                      <Text style={styles.redeemBtnText}>150 P</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.offerRow, { backgroundColor: palette.background, borderColor: palette.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.offerTitle, { color: palette.textMain }]}>
                        15% VIP Tax-Free + OTC Bonus Voucher
                      </Text>
                      <Text style={[styles.offerMeta, { color: palette.textMuted }]}>
                        Stackable with 10% Japan Tax-Free shopping
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.redeemBtn, { backgroundColor: palette.coral, borderColor: palette.gold }]}
                      onPress={() =>
                        handleRedeemVoucher('15% VIP Pharmacy Reward', '15% VIP OFF', 300, 'PAYKE15VIP')
                      }
                    >
                      <Text style={styles.redeemBtnText}>300 P</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {arcadeState.vouchers.length > 0 && (
                <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <Text style={[styles.cardTitle, { color: palette.textMain }]}>My Unlocked Vouchers</Text>
                  {arcadeState.vouchers.map((v) => (
                    <View
                      key={v.id}
                      style={[styles.voucherTicket, { backgroundColor: palette.background, borderColor: palette.gold }]}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={[styles.offerTitle, { color: palette.textMain }]}>{v.title}</Text>
                        <View style={[styles.discountBadge, { backgroundColor: palette.coral }]}>
                          <Text style={styles.discountBadgeText}>{v.discountLabel}</Text>
                        </View>
                      </View>
                      <View style={styles.barcodeVisual}>
                        <Text style={styles.barcodeBars}>|||| ||| || |||| | ||| |||| || |||</Text>
                        <Text style={styles.barcodeCode}>{v.code}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                        <Text style={[styles.offerMeta, { color: palette.textMuted }]}>
                          Expires {v.expiresAt}
                        </Text>
                        {onScanVoucherCode && (
                          <TouchableOpacity
                            style={[styles.verifyBtn, { borderColor: palette.primary }]}
                            onPress={() => {
                              onClose();
                              onScanVoucherCode(v.code);
                            }}
                          >
                            <Text style={[styles.verifyBtnText, { color: palette.primary }]}>
                              Verify in Scanner
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'web' ? 14 : 50,
    paddingBottom: 14,
    borderBottomWidth: 2,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBadge: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
  headerSub: { color: 'rgba(255,255,255,0.75)', fontSize: 11, fontWeight: '600' },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  pointsStat: { alignItems: 'center', gap: 2 },
  pointsValue: { fontSize: 16, fontWeight: '900' },
  pointsLabel: { fontSize: 10.5, fontWeight: '600' },
  pointsDivider: { width: 1, height: 28, backgroundColor: 'rgba(150,150,170,0.25)' },
  tabBar: { maxHeight: 54 },
  tabBarContent: { paddingHorizontal: 14, paddingVertical: 10, gap: 8, alignItems: 'center' },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  tabText: { fontSize: 12, fontWeight: '800' },
  card: { borderRadius: 16, padding: 16, borderWidth: 1 },
  cardTitle: { fontSize: 17, fontWeight: '900', marginBottom: 4 },
  cardSub: { fontSize: 12.5, marginBottom: 14 },
  prizeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', marginBottom: 14 },
  prizeTile: {
    width: '30.5%',
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    gap: 6,
  },
  prizeLabel: { fontSize: 12, fontWeight: '900', textAlign: 'center' },
  statusMsg: { fontSize: 13, fontWeight: '700', textAlign: 'center', marginBottom: 14 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
  tttGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    marginBottom: 16,
    maxWidth: 290,
    alignSelf: 'center',
  },
  tttCell: {
    width: 86,
    height: 86,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tttSymbol: { fontSize: 34 },
  memoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    marginBottom: 16,
  },
  memoryCard: {
    width: '22%',
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noticeBox: { padding: 10, borderRadius: 10, borderWidth: 1, marginTop: 4 },
  noticeText: { fontSize: 12, fontWeight: '700' },
  offerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  offerTitle: { fontSize: 13.5, fontWeight: '800' },
  offerMeta: { fontSize: 11.5, marginTop: 2 },
  redeemBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  redeemBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  voucherTicket: {
    marginTop: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  discountBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  discountBadgeText: { color: '#FFFFFF', fontSize: 10.5, fontWeight: '900' },
  barcodeVisual: {
    marginTop: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  barcodeBars: { fontSize: 18, letterSpacing: 2, color: '#111827', fontWeight: '900' },
  barcodeCode: { fontSize: 12, fontWeight: '800', color: '#111827', marginTop: 2, letterSpacing: 1 },
  verifyBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  verifyBtnText: { fontSize: 11.5, fontWeight: '800' },
});
