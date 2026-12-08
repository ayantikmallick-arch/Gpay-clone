import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { App as CapApp } from '@capacitor/app';
import {
  auth,
  deriveUserProfile,
  isNativeCapacitor,
  loadExternalGoogleProfile,
  saveExternalGoogleProfile,
  signInWithGoogle,
  signOutGoogle,
} from './firebase';
import { AppScreen, BankAccount, ParsedUpiData, QuickContact, ThemeMode, Transaction, UserProfile } from './types';
import { INITIAL_BANKS, INITIAL_TRANSACTIONS, QUICK_CONTACTS } from './data/mockData';
import { formatINR, generateUtr } from './utils/upiParser';
import { HomeScreen } from './components/HomeScreen';
import { MoneyScreen } from './components/MoneyScreen';
import { YouScreen } from './components/YouScreen';
import { QrScannerScreen } from './components/QrScannerScreen';
import { PayScreen } from './components/PayScreen';
import { PinPurpose, UpiPinScreen } from './components/UpiPinScreen';
import { PaymentSuccessScreen } from './components/PaymentSuccessScreen';
import { ReceiptScreen } from './components/ReceiptScreen';
import {
  BankTransferScreen,
  BillsScreen,
  ContactChatScreen,
  MobileRechargeScreen,
  PayAnyoneScreen,
  RewardsScreen,
  SearchScreen,
  YourQrScreen,
} from './components/SecondaryScreens';
import { SandboxPanel } from './components/SandboxPanel';
import { LoginScreen } from './components/LoginScreen';
import { LumoSplashScreen } from './components/LumoSplashScreen';
import { PinSetupScreen } from './components/PinSetupScreen';
import { AppLockScreen } from './components/AppLockScreen';
import { CheckCircle2, Gauge, ShieldCheck } from 'lucide-react';

const STORAGE_KEY_BANKS = 'gpay_test_banks_v3';
const STORAGE_KEY_TXS = 'gpay_test_txs_v2';
const STORAGE_KEY_THEME = 'gpay_test_theme_v2';
const STORAGE_KEY_PIN = 'gpay_test_upi_pin_v1';
const STORAGE_KEY_APP_PIN = 'gpay_app_pin_v1';
const STORAGE_KEY_PINS_SET = 'gpay_pins_configured_v1';
const STORAGE_KEY_FINGERPRINT = 'gpay_fingerprint_v1';
const STORAGE_KEY_UPILITE = 'gpay_test_upilite_v3';
const STORAGE_KEY_MOBILE = 'gpay_bound_mobile_v1';
const STORAGE_KEY_PERMS = 'gpay_perms_v1';

export function App() {
  const [screen, setScreen] = useState<AppScreen>('home');
  const [returnScreen, setReturnScreen] = useState<AppScreen>('home');
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return (localStorage.getItem(STORAGE_KEY_THEME) as ThemeMode) || 'light';
    } catch {
      return 'light';
    }
  });
  const [upiPin, setUpiPin] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_PIN) || '1234';
    } catch {
      return '1234';
    }
  });
  const [banks, setBanks] = useState<BankAccount[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_BANKS);
      return saved ? JSON.parse(saved) : INITIAL_BANKS;
    } catch {
      return INITIAL_BANKS;
    }
  });
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_TXS);
      return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
    } catch {
      return INITIAL_TRANSACTIONS;
    }
  });

  const [selectedBankId, setSelectedBankId] = useState<string>(banks[0]?.id || 'icici-2020');
  const [activePayee, setActivePayee] = useState<ParsedUpiData | null>(null);
  const [activeContact, setActiveContact] = useState<QuickContact | null>(null);
  const [pendingAmount, setPendingAmount] = useState<number>(0);
  const [pendingNote, setPendingNote] = useState<string>('');
  const [completedTx, setCompletedTx] = useState<Transaction | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [appLockEnabled, setAppLockEnabled] = useState<boolean>(false);
  const [appPin, setAppPin] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_APP_PIN) || '1234';
    } catch {
      return '1234';
    }
  });
  const [pinsConfigured, setPinsConfigured] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_PINS_SET) === '1';
    } catch {
      return false;
    }
  });
  const [fingerprintEnabled, setFingerprintEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_FINGERPRINT) === '1';
    } catch {
      return false;
    }
  });
  const [appLocked, setAppLocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_PINS_SET) === '1';
    } catch {
      return false;
    }
  });
  const [upiLiteBalance, setUpiLiteBalance] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_UPILITE);
      return saved ? Number(saved) : 2790;
    } catch {
      return 2790;
    }
  });
  const [rewardsTotal, setRewardsTotal] = useState<number>(5);

  const [pinPurpose, setPinPurpose] = useState<PinPurpose | null>(null);
  const [revealedBanks, setRevealedBanks] = useState<Record<string, boolean>>({});
  const [balancePopupBank, setBalancePopupBank] = useState<BankAccount | null>(null);
  const [showCibilPopup, setShowCibilPopup] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [pendingTabAfterUnlock, setPendingTabAfterUnlock] = useState<AppScreen | null>(null);
  const [boundMobile, setBoundMobile] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_MOBILE) || '';
    } catch {
      return '';
    }
  });
  const [permissionsGranted, setPermissionsGranted] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_PERMS) === '1';
    } catch {
      return false;
    }
  });
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [userProfile, setUserProfile] = useState<UserProfile>(() =>
    deriveUserProfile(null, boundMobile)
  );

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2450);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      const storedMobile = (() => {
        try {
          return localStorage.getItem(STORAGE_KEY_MOBILE) || '';
        } catch {
          return '';
        }
      })();
      const externalProfile = !firebaseUser ? loadExternalGoogleProfile() : null;
      const profile = externalProfile || deriveUserProfile(firebaseUser, storedMobile);
      setUserProfile(profile);
      setAuthReady(true);
      setBanks((prev) =>
        prev.map((b) => {
          const domain = b.upiHandle.split('@')[1] || 'okicici';
          return { ...b, upiHandle: `${profile.upiLocal}@${domain}` };
        })
      );
    });

    let removeCapListener: (() => void) | undefined;
    if (isNativeCapacitor()) {
      CapApp.addListener('appUrlOpen', ({ url }) => {
        if (!url.startsWith('com.paygpay://auth')) return;
        const qIndex = url.indexOf('?');
        if (qIndex === -1) return;
        const q = new URLSearchParams(url.slice(qIndex + 1));
        const mobile = (q.get('mobile') || '').replace(/\D/g, '').slice(-10);
        const profile = saveExternalGoogleProfile({
          uid: q.get('uid') || '',
          name: q.get('name') || '',
          email: q.get('email') || '',
          photo: q.get('photo') || '',
          mobile,
        });
        if (/^[6-9]\d{9}$/.test(mobile)) {
          setBoundMobile(mobile);
          try {
            localStorage.setItem(STORAGE_KEY_MOBILE, mobile);
          } catch {
            // ignore
          }
        }
        setUserProfile(profile);
        setAuthReady(true);
        setBanks((prev) =>
          prev.map((b) => {
            const domain = b.upiHandle.split('@')[1] || 'okicici';
            return { ...b, upiHandle: `${profile.upiLocal}@${domain}` };
          })
        );
      }).then((handle) => {
        removeCapListener = () => handle.remove();
      });
    }

    return () => {
      unsub();
      if (removeCapListener) removeCapListener();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_BANKS, JSON.stringify(banks));
    } catch {
      // ignore
    }
  }, [banks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TXS, JSON.stringify(transactions));
    } catch {
      // ignore
    }
  }, [transactions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_THEME, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PIN, upiPin);
    } catch {
      // ignore
    }
  }, [upiPin]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_UPILITE, String(upiLiteBalance));
    } catch {
      // ignore
    }
  }, [upiLiteBalance]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const handleGoogleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Google Sign-In cancelled';
      showToast(msg.slice(0, 60));
    }
  };

  const handleGoogleSignOut = async () => {
    try {
      await signOutGoogle();
      showToast('Signed out of Google account');
    } catch {
      showToast('Could not sign out');
    }
  };

  const selectedBank = banks.find((b) => b.id === selectedBankId) || banks[0];
  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  const handleNavigateTab = (tab: 'home' | 'money' | 'you') => {
    if (appLockEnabled && tab === 'money' && screen !== 'money') {
      setPendingTabAfterUnlock('money');
      setReturnScreen(screen);
      setPinPurpose({ kind: 'app-unlock' });
      setScreen('pin');
      return;
    }
    setScreen(tab);
  };

  const handlePayeeSelected = (payee: ParsedUpiData) => {
    setActivePayee(payee);
    setScreen('pay');
  };

  const handleProceedToPay = (amount: number, note: string, receiverName: string) => {
    if (!activePayee) return;
    const updatedPayee: ParsedUpiData = {
      ...activePayee,
      payeeName: receiverName.trim() || activePayee.payeeName,
    };
    setActivePayee(updatedPayee);
    setPendingAmount(amount);
    setPendingNote(note);

    // UPI Lite pays PIN-free and deducts directly from upiLiteBalance
    if (selectedBankId === 'upi-lite') {
      setScreen('transferring');
      setTimeout(() => {
        const randomSuffix = Math.random().toString(36).slice(2, 10).toUpperCase();
        const newTx: Transaction = {
          id: `tx-${Date.now()}`,
          utr: generateUtr(),
          googleTxId: `CICAg${randomSuffix}`,
          payeeName: updatedPayee.payeeName,
          upiId: updatedPayee.upiId,
          amount,
          note: note || undefined,
          bankId: 'upi-lite',
          bankLabel: 'UPI Lite',
          timestamp: new Date().toISOString(),
          status: 'SUCCESS',
          type: 'DEBIT',
          pspLabel: updatedPayee.pspLabel,
        };

        setUpiLiteBalance((prev) => Math.max(0, Number((prev - amount).toFixed(2))));
        setTransactions((prev) => [newTx, ...prev]);
        setCompletedTx(newTx);
        setScreen('success');
      }, 550);
      return;
    }

    setReturnScreen('pay');
    setPinPurpose({
      kind: 'pay',
      payee: updatedPayee,
      amount,
      bank: selectedBank,
    });
    setScreen('pin');
  };

  const handleTopUpUpiLite = (amount: number) => {
    const primary = banks[0];
    if (!primary || primary.balance < amount) {
      showToast('Insufficient primary bank balance for UPI Lite top-up');
      return;
    }
    const randomSuffix = Math.random().toString(36).slice(2, 10).toUpperCase();
    const topupTx: Transaction = {
      id: `tx-${Date.now()}`,
      utr: generateUtr(),
      googleTxId: `CICAg${randomSuffix}`,
      payeeName: 'UPI Lite Top-up',
      upiId: primary.upiHandle,
      amount,
      note: 'Added to UPI Lite',
      bankId: primary.id,
      bankLabel: `${primary.bankName} ••••${primary.accountLast4}`,
      timestamp: new Date().toISOString(),
      status: 'SUCCESS',
      type: 'DEBIT',
      pspLabel: 'UPI Lite Wallet',
    };
    setBanks((prev) =>
      prev.map((b, idx) =>
        idx === 0 ? { ...b, balance: Number((b.balance - amount).toFixed(2)) } : b
      )
    );
    setUpiLiteBalance((prev) => Number((prev + amount).toFixed(2)));
    setTransactions((prev) => [topupTx, ...prev]);
    showToast(`Added ₹${amount} to UPI Lite from ${primary.shortName}`);
  };

  const handleRequestCheckBalance = (bank: BankAccount) => {
    setReturnScreen(screen);
    setPinPurpose({ kind: 'balance', bank });
    setScreen('pin');
  };

  const handleRequestCibil = () => {
    setReturnScreen(screen);
    setPinPurpose({ kind: 'cibil' });
    setScreen('pin');
  };

  const handleRequestChangePin = () => {
    setReturnScreen('you');
    setPinPurpose({ kind: 'change-pin-verify', bank: selectedBank });
    setScreen('pin');
  };

  const handleOpenYourQr = () => {
    if (appLockEnabled) {
      setPendingTabAfterUnlock('your-qr');
      setReturnScreen(screen);
      setPinPurpose({ kind: 'app-unlock' });
      setScreen('pin');
      return;
    }
    setScreen('your-qr');
  };

  const handlePinSuccess = (enteredPin: string) => {
    if (!pinPurpose) return;

    if (pinPurpose.kind === 'pay') {
      setScreen('transferring');
      setTimeout(() => {
        const randomSuffix = Math.random().toString(36).slice(2, 10).toUpperCase();
        const newTx: Transaction = {
          id: `tx-${Date.now()}`,
          utr: generateUtr(),
          googleTxId: `CICAg${randomSuffix}`,
          payeeName: pinPurpose.payee.payeeName,
          upiId: pinPurpose.payee.upiId,
          amount: pinPurpose.amount,
          note: pendingNote || undefined,
          bankId: pinPurpose.bank.id,
          bankLabel: `${pinPurpose.bank.bankName} ••••${pinPurpose.bank.accountLast4}`,
          timestamp: new Date().toISOString(),
          status: 'SUCCESS',
          type: 'DEBIT',
          pspLabel: pinPurpose.payee.pspLabel,
        };

        setBanks((prev) =>
          prev.map((b) =>
            b.id === pinPurpose.bank.id
              ? { ...b, balance: Math.max(0, Number((b.balance - pinPurpose.amount).toFixed(2))) }
              : b
          )
        );
        setTransactions((prev) => [newTx, ...prev]);
        setCompletedTx(newTx);
        setPinPurpose(null);
        setScreen('success');
      }, 550);
      return;
    }

    if (pinPurpose.kind === 'balance') {
      setRevealedBanks((prev) => ({ ...prev, [pinPurpose.bank.id]: true }));
      setBalancePopupBank(pinPurpose.bank);
      setPinPurpose(null);
      setScreen(returnScreen);
      return;
    }

    if (pinPurpose.kind === 'cibil') {
      setShowCibilPopup(true);
      setPinPurpose(null);
      setScreen(returnScreen);
      return;
    }

    if (pinPurpose.kind === 'change-pin-verify') {
      setPinPurpose({ kind: 'change-pin-new', bank: pinPurpose.bank });
      return;
    }

    if (pinPurpose.kind === 'change-pin-new') {
      setUpiPin(enteredPin);
      setPinPurpose(null);
      setScreen('you');
      showToast(`UPI PIN updated to ${enteredPin}`);
      return;
    }

    if (pinPurpose.kind === 'app-unlock') {
      const target = pendingTabAfterUnlock || 'home';
      setPendingTabAfterUnlock(null);
      setPinPurpose(null);
      setScreen(target);
    }
  };

  const handleResetSandbox = () => {
    setBanks(INITIAL_BANKS);
    setTransactions(INITIAL_TRANSACTIONS);
    setSelectedBankId(INITIAL_BANKS[0].id);
    setRewardsTotal(5);
    setUpiLiteBalance(2790);
    setUpiPin('1234');
    setRevealedBanks({});
    setScreen('home');
    showToast('Sandbox reset (UPI PIN: 1234)');
  };

  const handleMobileBound = (tenDigitMobile: string) => {
    setBoundMobile(tenDigitMobile);
    try {
      localStorage.setItem(STORAGE_KEY_MOBILE, tenDigitMobile);
    } catch {
      // ignore
    }
    setUserProfile((prev) => ({ ...prev, upiNumber: tenDigitMobile }));
  };

  const handlePermissionsDone = () => {
    setPermissionsGranted(true);
    try {
      localStorage.setItem(STORAGE_KEY_PERMS, '1');
    } catch {
      // ignore
    }
  };

  const handlePinsSetupComplete = (
    newAppPin: string,
    newUpiPin: string,
    enableFp: boolean
  ) => {
    setAppPin(newAppPin);
    setUpiPin(newUpiPin);
    setFingerprintEnabled(enableFp);
    setPinsConfigured(true);
    setAppLocked(false);
    try {
      localStorage.setItem(STORAGE_KEY_APP_PIN, newAppPin);
      localStorage.setItem(STORAGE_KEY_PIN, newUpiPin);
      localStorage.setItem(STORAGE_KEY_FINGERPRINT, enableFp ? '1' : '0');
      localStorage.setItem(STORAGE_KEY_PINS_SET, '1');
    } catch {
      // ignore
    }
  };

  const isDark = theme === 'dark';
  const needsOnboarding = !userProfile.isSignedIn || !/^[6-9]\d{9}$/.test(boundMobile);

  return (
    <div className={`app-stage ${isDark ? 'dark-stage' : ''}`}>
      <main className="phone-shell" aria-label="Google Pay">
        {!authReady || showSplash ? (
          <LumoSplashScreen theme={theme} />
        ) : needsOnboarding ? (
          <LoginScreen
            theme={theme}
            initialMobile={boundMobile}
            permissionsGranted={permissionsGranted}
            onPermissionsDone={handlePermissionsDone}
            onMobileBound={handleMobileBound}
          />
        ) : !pinsConfigured ? (
          <PinSetupScreen theme={theme} onComplete={handlePinsSetupComplete} />
        ) : appLocked ? (
          <AppLockScreen
            expectedPin={appPin}
            fingerprintEnabled={fingerprintEnabled}
            theme={theme}
            userName={userProfile.name}
            onUnlock={() => setAppLocked(false)}
          />
        ) : (
          <>
        {screen === 'home' && (
          <HomeScreen
            banks={banks}
            transactions={transactions}
            contacts={QUICK_CONTACTS}
            userProfile={userProfile}
            theme={theme}
            soundEnabled={soundEnabled}
            upiLiteBalance={upiLiteBalance}
            rewardsTotal={rewardsTotal}
            onGoogleSignIn={handleGoogleSignIn}
            onToggleTheme={toggleTheme}
            onToggleSound={() => setSoundEnabled((s) => !s)}
            onNavigateTab={handleNavigateTab}
            onOpenScanner={() => setScreen('scan')}
            onOpenSearch={() => setScreen('search')}
            onOpenPayAnyone={() => setScreen('pay-anyone')}
            onOpenBankTransfer={() => setScreen('bank-transfer')}
            onOpenMobileRecharge={() => setScreen('mobile-recharge')}
            onOpenBills={() => setScreen('bills')}
            onOpenRewards={() => setScreen('rewards')}
            onRequestCheckBalance={handleRequestCheckBalance}
            onRequestCibil={handleRequestCibil}
            onTopUpUpiLite={handleTopUpUpiLite}
            onOpenContactChat={(c) => {
              setActiveContact(c);
              setScreen('chat');
            }}
            onSelectPayee={handlePayeeSelected}
          />
        )}

        {screen === 'money' && (
          <MoneyScreen
            banks={banks}
            transactions={transactions}
            revealedBanks={revealedBanks}
            theme={theme}
            userProfile={userProfile}
            onNavigateTab={handleNavigateTab}
            onRequestCheckBalance={handleRequestCheckBalance}
            onRequestCibil={handleRequestCibil}
            onSelectTransaction={(tx) => {
              setCompletedTx(tx);
              setScreen('receipt');
            }}
          />
        )}

        {screen === 'you' && (
          <YouScreen
            banks={banks}
            userProfile={userProfile}
            theme={theme}
            appLockEnabled={appLockEnabled}
            fingerprintEnabled={fingerprintEnabled}
            upiLiteBalance={upiLiteBalance}
            rewardsTotal={rewardsTotal}
            onGoogleSignIn={handleGoogleSignIn}
            onGoogleSignOut={handleGoogleSignOut}
            onToggleTheme={toggleTheme}
            onToggleAppLock={() => {
              const next = !appLockEnabled;
              setAppLockEnabled(next);
              showToast(next ? 'Google PIN App Lock enabled' : 'App Lock disabled');
            }}
            onToggleFingerprint={() => {
              const next = !fingerprintEnabled;
              setFingerprintEnabled(next);
              try {
                localStorage.setItem(STORAGE_KEY_FINGERPRINT, next ? '1' : '0');
              } catch {
                // ignore
              }
              showToast(next ? 'Fingerprint unlock enabled' : 'Fingerprint unlock disabled');
            }}
            onRequestChangePin={handleRequestChangePin}
            onNavigateTab={handleNavigateTab}
            onOpenYourQr={handleOpenYourQr}
            onOpenRewards={() => setScreen('rewards')}
          />
        )}

        {screen === 'scan' && (
          <QrScannerScreen
            theme={theme}
            onBack={() => setScreen('home')}
            onOpenYourQr={handleOpenYourQr}
            onScanSuccess={handlePayeeSelected}
          />
        )}

        {screen === 'search' && (
          <SearchScreen
            contacts={QUICK_CONTACTS}
            theme={theme}
            onBack={() => setScreen('home')}
            onSelectPayee={handlePayeeSelected}
            onOpenContactChat={(c) => {
              setActiveContact(c);
              setScreen('chat');
            }}
          />
        )}

        {screen === 'pay-anyone' && (
          <PayAnyoneScreen
            contacts={QUICK_CONTACTS}
            theme={theme}
            onBack={() => setScreen('home')}
            onProceed={handlePayeeSelected}
          />
        )}

        {screen === 'bank-transfer' && (
          <BankTransferScreen
            theme={theme}
            onBack={() => setScreen('home')}
            onProceed={handlePayeeSelected}
          />
        )}

        {screen === 'mobile-recharge' && (
          <MobileRechargeScreen
            theme={theme}
            onBack={() => setScreen('home')}
            onProceed={handlePayeeSelected}
          />
        )}

        {screen === 'bills' && (
          <BillsScreen
            theme={theme}
            onBack={() => setScreen('home')}
            onProceed={handlePayeeSelected}
          />
        )}

        {screen === 'your-qr' && (
          <YourQrScreen
            bank={selectedBank}
            userName={userProfile.name}
            userUpiId={userProfile.upiId}
            theme={theme}
            onBack={() => setScreen('you')}
          />
        )}

        {screen === 'rewards' && (
          <RewardsScreen
            rewardsTotal={rewardsTotal}
            theme={theme}
            onBack={() => setScreen('home')}
            onClaimReward={(amt) => setRewardsTotal((r) => r + amt)}
          />
        )}

        {screen === 'chat' && activeContact && (
          <ContactChatScreen
            contact={activeContact}
            transactions={transactions}
            theme={theme}
            onBack={() => setScreen('home')}
            onPayContact={handlePayeeSelected}
          />
        )}

        {screen === 'pay' && activePayee && (
          <PayScreen
            payee={activePayee}
            banks={banks}
            upiLiteBalance={upiLiteBalance}
            selectedAccountId={selectedBankId}
            theme={theme}
            onSelectAccount={setSelectedBankId}
            onBack={() => setScreen('home')}
            onProceedToPay={handleProceedToPay}
          />
        )}

        {screen === 'pin' && pinPurpose && (
          <UpiPinScreen
            key={pinPurpose.kind}
            purpose={pinPurpose}
            expectedPin={pinPurpose.kind === 'app-unlock' ? appPin : upiPin}
            theme={theme}
            onBack={() => {
              setPinPurpose(null);
              setPendingTabAfterUnlock(null);
              setScreen(returnScreen);
            }}
            onResetUpiPin={() => {
              setPinPurpose({ kind: 'change-pin-new', bank: selectedBank });
            }}
            onSuccess={handlePinSuccess}
          />
        )}

        {screen === 'transferring' && activePayee && (
          <div
            className={`flex flex-col h-full justify-between ${
              isDark ? 'bg-[#131314] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
            }`}
          >
            <div />
            <div className="flex flex-col items-center text-center px-6">
              <div className="w-14 h-14 rounded-full border-[4px] border-[#D3E3FD] border-t-[#0B57D0] animate-spin-slow mb-5" />
              <p className="text-base font-medium">Paying {activePayee.payeeName}</p>
              <div className="mt-1 flex items-center gap-1.5 text-xs">
                <ShieldCheck className="w-4 h-4 text-[#146C2E]" />
                <span>Banking name: {activePayee.payeeName}</span>
              </div>
              <p className="mt-1 text-xs font-mono-code opacity-75">{activePayee.upiId}</p>
              <p className="mt-4 text-4xl font-normal tabular-nums">
                {formatINR(pendingAmount, pendingAmount % 1 !== 0)}
              </p>
            </div>

            <div
              className={`rounded-t-[20px] px-5 py-5 border-t flex items-center gap-3 ${
                isDark
                  ? 'bg-[#1E1F20] border-[#333537]'
                  : 'bg-white border-[#EAEAEA]'
              }`}
            >
              <div className="w-4 h-4 rounded-full border-2 border-[#0B57D0]/30 border-t-[#0B57D0] animate-spin-slow shrink-0" />
              <p className="text-sm font-medium">
                Confirming payment of {formatINR(pendingAmount, pendingAmount % 1 !== 0)}...
              </p>
            </div>
          </div>
        )}

        {screen === 'success' && completedTx && (
          <PaymentSuccessScreen
            transaction={completedTx}
            senderName={userProfile.name}
            senderUpiId={userProfile.upiId}
            soundEnabled={soundEnabled}
            theme={theme}
            onDone={() => setScreen('home')}
            onOpenScanner={() => setScreen('scan')}
          />
        )}

        {screen === 'receipt' && completedTx && (
          <ReceiptScreen
            transaction={completedTx}
            theme={theme}
            onBack={() => setScreen('money')}
            onPayAgain={() =>
              handlePayeeSelected({
                upiId: completedTx.upiId,
                payeeName: completedTx.payeeName,
                currency: 'INR',
                pspLabel: completedTx.pspLabel,
                isMerchant: false,
                rawPayload: `upi://pay?pa=${completedTx.upiId}&pn=${encodeURIComponent(
                  completedTx.payeeName
                )}&cu=INR`,
              })
            }
          />
        )}

        {/* Balance Result Modal after UPI PIN */}
        {balancePopupBank && (
          <div className="absolute inset-0 z-40 bg-black/50 flex items-center justify-center p-5">
            <div
              className={`w-full rounded-3xl p-5 shadow-xl text-center animate-slide-up ${
                isDark ? 'bg-[#1E1F20] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
              }`}
            >
              <CheckCircle2 className="w-10 h-10 text-[#146C2E] mx-auto" />
              <p className="text-xs opacity-70 mt-2">
                {balancePopupBank.bankName} ••••{balancePopupBank.accountLast4}
              </p>
              <p className="text-3xl font-bold tabular-nums mt-1 text-[#146C2E] dark:text-emerald-400">
                {formatINR(balancePopupBank.balance)}
              </p>
              <p className="text-[11px] opacity-65 mt-1">Available Savings Balance</p>
              <button
                onClick={() => setBalancePopupBank(null)}
                className="mt-5 w-full py-2.5 rounded-full bg-[#0B57D0] text-white text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {/* CIBIL Result Modal after PIN */}
        {showCibilPopup && (
          <div className="absolute inset-0 z-40 bg-black/50 flex items-center justify-center p-5">
            <div
              className={`w-full rounded-3xl p-5 shadow-xl text-center animate-slide-up ${
                isDark ? 'bg-[#1E1F20] text-[#E3E3E3]' : 'bg-white text-[#1F1F1F]'
              }`}
            >
              <Gauge className="w-10 h-10 text-[#0B57D0] mx-auto" />
              <p className="text-xs opacity-70 mt-2">CIBIL Credit Score</p>
              <p className="text-4xl font-bold tabular-nums mt-1">791</p>
              <p className="text-xs font-semibold text-[#146C2E] dark:text-emerald-400 mt-1">
                Excellent • 100% On-time Payments
              </p>
              <button
                onClick={() => setShowCibilPopup(false)}
                className="mt-5 w-full py-2.5 rounded-full bg-[#0B57D0] text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Toast */}
        {toastMsg && (
          <div className="absolute bottom-20 inset-x-6 z-50 bg-[#1F1F1F] text-white text-xs px-4 py-2.5 rounded-xl text-center shadow-lg">
            {toastMsg}
          </div>
        )}
          </>
        )}
      </main>

      <SandboxPanel
        onSimulateScan={handlePayeeSelected}
        onResetSandbox={handleResetSandbox}
      />
    </div>
  );
}

export default App;
