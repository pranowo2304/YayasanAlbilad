import React, { useState, useEffect, useRef } from 'react';
import { Transaction, Budget, Donor, ZiswafRecord, DonationEvent, AppNotification, UnitInfo, UnitType, UserRole, FoundationSettings, FoundationOfficial, FoundationDivision, SystemUser, UserAccess, BankAccount, Branch, CoaAccount, FixedAsset, JournalAdjustment, InterUnitLoan, ClosedPeriod } from './types';
import { UNITS_DATA, INITIAL_TRANSACTIONS, INITIAL_BUDGETS, INITIAL_DONORS, INITIAL_NOTIFICATIONS, INITIAL_ZISWAF, INITIAL_DONATION_EVENTS, INITIAL_FOUNDATION_SETTINGS, INITIAL_OFFICIALS, INITIAL_DIVISIONS, INITIAL_USERS, INITIAL_BANK_ACCOUNTS, INITIAL_BRANCHES, INITIAL_ASSETS } from './data/seedData';
import { INITIAL_COA_ACCOUNTS } from './data/coaData';
import { Navbar } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { TransactionsView } from './components/TransactionsView';
import { AdjustmentView } from './components/AdjustmentView';
import { InterUnitLoansView } from './components/InterUnitLoansView';
import { UnitsView } from './components/UnitsView';
import { BudgetView } from './components/BudgetView';
import { ReportsView } from './components/ReportsView';
import { DonorsView } from './components/DonorsView';
import { ZiswafView } from './components/ZiswafView';
import { DonationEventsView } from './components/DonationEventsView';
import { SettingsView } from './components/SettingsView';
import { TransactionFormView } from './components/TransactionFormView';
import { ReceiptModal } from './components/ReceiptModal';
import { PublicPortalView } from './components/PublicPortalView';
import { LoginView } from './components/LoginView';
import { GeneralLedgerView } from './components/GeneralLedgerView';
import { CoaConsolidationView } from './components/CoaConsolidationView';
import { AnalyticsView } from './components/AnalyticsView';
import { AssetsView } from './components/AssetsView';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  User,
} from 'firebase/auth';
import { auth, firebaseAuthDomain, googleProvider, provisionUserAuthAccount } from './firebase';
import {
  fetchCollection,
  fetchActiveDonationEvents,
  fetchDocument,
  saveDocument,
  saveDocumentsBatch,
  deleteDocument,
  checkFirestoreConnection,
  normalizeUserEmailKey,
  buildUserAccessRecord,
} from './services/firestoreService';

const BOOTSTRAPPED_ADMIN_EMAILS = ['dkmalbiladtv@gmail.com', 'pranowo.tfc@gmail.com'];

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('al_bilad_transactions');
    return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
  });

  const [budgets, setBudgets] = useState<Budget[]>(() => {
    const saved = localStorage.getItem('al_bilad_budgets');
    return saved ? JSON.parse(saved) : INITIAL_BUDGETS;
  });

  const [donors, setDonors] = useState<Donor[]>(() => {
    const saved = localStorage.getItem('al_bilad_donors');
    return saved ? JSON.parse(saved) : INITIAL_DONORS;
  });

  const [ziswafList, setZiswafList] = useState<ZiswafRecord[]>(() => {
    const saved = localStorage.getItem('al_bilad_ziswaf');
    return saved ? JSON.parse(saved) : INITIAL_ZISWAF;
  });

  const [donationEvents, setDonationEvents] = useState<DonationEvent[]>(() => {
    const saved = localStorage.getItem('al_bilad_donation_events');
    return saved ? JSON.parse(saved) : INITIAL_DONATION_EVENTS;
  });

  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    const saved = localStorage.getItem('al_bilad_notifications');
    return saved ? JSON.parse(saved) : INITIAL_NOTIFICATIONS;
  });

  const [settings, setSettings] = useState<FoundationSettings>(() => {
    const saved = localStorage.getItem('al_bilad_settings');
    return saved ? JSON.parse(saved) : INITIAL_FOUNDATION_SETTINGS;
  });

  const [officials, setOfficials] = useState<FoundationOfficial[]>(() => {
    const saved = localStorage.getItem('al_bilad_officials');
    return saved ? JSON.parse(saved) : INITIAL_OFFICIALS;
  });

  const [divisions, setDivisions] = useState<FoundationDivision[]>(() => {
    const saved = localStorage.getItem('al_bilad_divisions');
    return saved ? JSON.parse(saved) : INITIAL_DIVISIONS;
  });

  const [users, setUsers] = useState<SystemUser[]>(() => {
    const saved = localStorage.getItem('al_bilad_users');
    return saved ? JSON.parse(saved) : INITIAL_USERS;
  });

  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>(() => {
    const saved = localStorage.getItem('al_bilad_bank_accounts');
    return saved ? JSON.parse(saved) : INITIAL_BANK_ACCOUNTS;
  });

  const [branches, setBranches] = useState<Branch[]>(() => {
    const saved = localStorage.getItem('al_bilad_branches');
    return saved ? JSON.parse(saved) : INITIAL_BRANCHES;
  });

  const [coaAccounts, setCoaAccounts] = useState<CoaAccount[]>(() => {
    const saved = localStorage.getItem('al_bilad_coa_accounts');
    return saved ? JSON.parse(saved) : INITIAL_COA_ACCOUNTS;
  });

  const mergeUnitsWithDefaults = (savedUnits: UnitInfo[]): UnitInfo[] =>
    UNITS_DATA.map((def) => {
      const found = savedUnits.find((u) => u.id === def.id);
      return found ? { ...def, ...found, id: def.id } : def;
    });

  const [units, setUnits] = useState<UnitInfo[]>(() => {
    const saved = localStorage.getItem('al_bilad_units');
    return saved ? mergeUnitsWithDefaults(JSON.parse(saved)) : UNITS_DATA;
  });

  const [assets, setAssets] = useState<FixedAsset[]>(() => {
    const saved = localStorage.getItem('al_bilad_assets');
    return saved ? JSON.parse(saved) : INITIAL_ASSETS;
  });

  const [journalAdjustments, setJournalAdjustments] = useState<JournalAdjustment[]>(() => {
    const saved = localStorage.getItem('al_bilad_journal_adjustments');
    return saved ? JSON.parse(saved) : [];
  });

  const [interUnitLoans, setInterUnitLoans] = useState<InterUnitLoan[]>(() => {
    const saved = localStorage.getItem('al_bilad_inter_unit_loans');
    return saved ? JSON.parse(saved) : [];
  });

  const [closedPeriods, setClosedPeriods] = useState<ClosedPeriod[]>(() => {
    const saved = localStorage.getItem('al_bilad_closed_periods');
    return saved ? JSON.parse(saved) : [];
  });

  const [activeTab, setActiveTab] = useState<string>('public-portal');
  const [selectedUnitFilter, setSelectedUnitFilter] = useState<UnitType | 'all'>('all');
  const [selectedLedgerAccountCode, setSelectedLedgerAccountCode] = useState<string | undefined>(undefined);
  
  const [currentUserRole, setCurrentUserRole] = useState<UserRole>('Super Admin');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('al_bilad_dark') === 'true';
  });

  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [selectedReceiptTransaction, setSelectedReceiptTransaction] = useState<Transaction | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [enteredAdminSession, setEnteredAdminSession] = useState<boolean>(false);
  const [resolvedUserAccess, setResolvedUserAccess] = useState<UserAccess | null>(null);
  const [authRefreshTick, setAuthRefreshTick] = useState<number>(0);
  const pendingLoginRedirectRef = useRef<boolean>(false);

  // Subscribe to Firebase Auth state & validate server connection on boot
  useEffect(() => {
    void checkFirestoreConnection();
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      setAuthError(null);
      if (!user) {
        setResolvedUserAccess(null);
      }
    });
    return unsubscribe;
  }, []);

  // Sync data from Firestore once auth state is resolved (never blind-write on mount)
  useEffect(() => {
    if (!authReady) return;
    let isMounted = true;

    (async () => {
      setIsLoading(true);
      try {
        if (!authUser) {
          setResolvedUserAccess(null);
          // Public portal read-only sync for active donation campaigns
          try {
            const activeEvents = await fetchActiveDonationEvents();
            if (isMounted && activeEvents.length > 0) {
              setDonationEvents(activeEvents);
            }
          } catch {
            // Fall back to local cache if offline
          }
          return;
        }

        const normalizedEmail = (authUser.email || '').trim().toLowerCase();
        const isBootstrappedAdmin = BOOTSTRAPPED_ADMIN_EMAILS.includes(normalizedEmail);

        // Look up registered Master User access record for this signed-in email
        let ownAccess: UserAccess | null = null;
        if (normalizedEmail) {
          try {
            ownAccess = await fetchDocument<UserAccess>(
              'userAccess',
              normalizeUserEmailKey(normalizedEmail)
            );
          } catch {
            ownAccess = null;
          }
        }

        if (!isMounted) return;
        setResolvedUserAccess(ownAccess);

        const isProvisionedAccount = Boolean(
          ownAccess &&
            ownAccess.status === 'Aktif' &&
            ownAccess.authUid &&
            ownAccess.authUid === authUser.uid
        );

        // Require either a verified email OR a Super-Admin-provisioned UID binding
        if (!authUser.emailVerified && !isProvisionedAccount) {
          pendingLoginRedirectRef.current = false;
          setEnteredAdminSession(false);
          return;
        }

        if (ownAccess) {
          if (ownAccess.status !== 'Aktif' && !isBootstrappedAdmin) {
            pendingLoginRedirectRef.current = false;
            setEnteredAdminSession(false);
            setAuthError(
              'Status akun Anda di Master User & Role saat ini Nonaktif. Hubungi Super Admin untuk mengaktifkan kembali.'
            );
            return;
          }
          setCurrentUserRole(ownAccess.role);
          if (ownAccess.role === 'Super Admin') {
            setSelectedUnitFilter('all');
          } else if (ownAccess.unit !== 'all' && ownAccess.unit !== 'yayasan') {
            setSelectedUnitFilter(ownAccess.unit);
          }
        }

        // Verify staff/admin access on a single document before querying all collections
        const cloudSettings = await fetchDocument<FoundationSettings>('settings', 'main');

        const [
          cloudOfficials,
          cloudDivisions,
          cloudUsers,
          cloudBank,
          cloudBranches,
          cloudTrx,
          cloudEvents,
          cloudZiswaf,
          cloudDonors,
          cloudBudgets,
          cloudCoa,
          cloudUnits,
          cloudAssets,
          cloudAdjustments,
          cloudInterUnitLoans,
          cloudClosedPeriods,
        ] = await Promise.all([
          fetchCollection<FoundationOfficial>('officials'),
          fetchCollection<FoundationDivision>('divisions'),
          fetchCollection<SystemUser>('users'),
          fetchCollection<BankAccount>('bankAccounts'),
          fetchCollection<Branch>('branches'),
          fetchCollection<Transaction>('transactions'),
          fetchCollection<DonationEvent>('donationEvents'),
          fetchCollection<ZiswafRecord>('ziswafRecords'),
          fetchCollection<Donor>('donors'),
          fetchCollection<Budget>('budgetItems'),
          fetchCollection<CoaAccount>('chartOfAccounts'),
          fetchCollection<UnitInfo>('units'),
          fetchCollection<FixedAsset>('assets'),
          fetchCollection<JournalAdjustment>('journalAdjustments'),
          fetchCollection<InterUnitLoan>('interUnitLoans'),
          fetchCollection<ClosedPeriod>('closedPeriods'),
        ]);

        if (!isMounted) return;

        if (cloudSettings) setSettings(cloudSettings);
        if (cloudOfficials.length > 0) setOfficials(cloudOfficials);
        if (cloudDivisions.length > 0) setDivisions(cloudDivisions);
        if (cloudUsers.length > 0) setUsers(cloudUsers);
        if (cloudBank.length > 0) setBankAccounts(cloudBank);
        if (cloudBranches.length > 0) setBranches(cloudBranches);
        if (cloudCoa.length > 0) setCoaAccounts(cloudCoa);
        if (cloudUnits.length > 0) setUnits(mergeUnitsWithDefaults(cloudUnits));
        setAssets(cloudAssets);
        setJournalAdjustments(cloudAdjustments);
        setInterUnitLoans(cloudInterUnitLoans);
        setClosedPeriods(cloudClosedPeriods);
        setTransactions(cloudTrx);
        setDonationEvents(cloudEvents);
        setZiswafList(cloudZiswaf);
        setDonors(cloudDonors);
        setBudgets(cloudBudgets);

        if (pendingLoginRedirectRef.current) {
          pendingLoginRedirectRef.current = false;
          setEnteredAdminSession(true);
          setActiveTab('dashboard');
        }
      } catch (err) {
        if (!isMounted) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
          pendingLoginRedirectRef.current = false;
          setEnteredAdminSession(false);
          setAuthError(
            'Akun email ini belum terdaftar sebagai user aktif di Master User & Role Yayasan Masjid Al Bilad. Hubungi Super Admin untuk mendaftarkan email Anda.'
          );
        } else {
          console.warn('Error loading from cloud:', err);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [authReady, authUser, authRefreshTick]);

  // Persist local cache only (never write to Firestore inside state effects)
  useEffect(() => {
    localStorage.setItem('al_bilad_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('al_bilad_budgets', JSON.stringify(budgets));
  }, [budgets]);

  useEffect(() => {
    localStorage.setItem('al_bilad_donors', JSON.stringify(donors));
  }, [donors]);

  useEffect(() => {
    localStorage.setItem('al_bilad_ziswaf', JSON.stringify(ziswafList));
  }, [ziswafList]);

  useEffect(() => {
    localStorage.setItem('al_bilad_donation_events', JSON.stringify(donationEvents));
  }, [donationEvents]);

  useEffect(() => {
    localStorage.setItem('al_bilad_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('al_bilad_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('al_bilad_officials', JSON.stringify(officials));
  }, [officials]);

  useEffect(() => {
    localStorage.setItem('al_bilad_divisions', JSON.stringify(divisions));
  }, [divisions]);

  useEffect(() => {
    localStorage.setItem('al_bilad_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('al_bilad_bank_accounts', JSON.stringify(bankAccounts));
  }, [bankAccounts]);

  useEffect(() => {
    localStorage.setItem('al_bilad_branches', JSON.stringify(branches));
  }, [branches]);

  useEffect(() => {
    localStorage.setItem('al_bilad_coa_accounts', JSON.stringify(coaAccounts));
  }, [coaAccounts]);

  useEffect(() => {
    localStorage.setItem('al_bilad_units', JSON.stringify(units));
  }, [units]);

  useEffect(() => {
    localStorage.setItem('al_bilad_assets', JSON.stringify(assets));
  }, [assets]);

  useEffect(() => {
    localStorage.setItem('al_bilad_journal_adjustments', JSON.stringify(journalAdjustments));
  }, [journalAdjustments]);

  useEffect(() => {
    localStorage.setItem('al_bilad_inter_unit_loans', JSON.stringify(interUnitLoans));
  }, [interUnitLoans]);

  useEffect(() => {
    localStorage.setItem('al_bilad_closed_periods', JSON.stringify(closedPeriods));
  }, [closedPeriods]);

  useEffect(() => {
    localStorage.setItem('al_bilad_dark', darkMode ? 'true' : 'false');
  }, [darkMode]);

  const handleEmailSignIn = async (email: string, password: string) => {
    setIsSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    pendingLoginRedirectRef.current = true;
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      if (!cred.user.emailVerified) {
        let isProvisioned = false;
        try {
          const ownAccess = await fetchDocument<UserAccess>(
            'userAccess',
            normalizeUserEmailKey(normalizedEmail)
          );
          isProvisioned = Boolean(
            ownAccess &&
              ownAccess.status === 'Aktif' &&
              ownAccess.authUid &&
              ownAccess.authUid === cred.user.uid
          );
        } catch {
          isProvisioned = false;
        }

        if (!isProvisioned) {
          pendingLoginRedirectRef.current = false;
          setAuthNotice(
            'Email Anda belum diverifikasi. Periksa Inbox/Spam untuk tautan verifikasi, atau minta Super Admin mengklik Aktivasi di Master User & Role agar akun langsung aktif.'
          );
        }
      }
    } catch (err) {
      pendingLoginRedirectRef.current = false;
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code || '')
          : '';
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setAuthError(
          'Email atau password salah, atau akun belum diaktivasi. Hubungi Super Admin untuk aktivasi akun di menu Master User & Role.'
        );
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Login Email/Password belum diaktifkan di Firebase Console → Authentication → Sign-in method.'
        );
      } else if (code === 'auth/too-many-requests') {
        setAuthError('Terlalu banyak percobaan gagal. Tunggu beberapa saat lalu coba lagi.');
      } else if (code === 'auth/invalid-email') {
        setAuthError('Format email tidak valid.');
      } else if (code === 'auth/network-request-failed') {
        setAuthError('Koneksi jaringan terganggu saat menghubungi layanan autentikasi.');
      } else {
        setAuthError(`Gagal masuk dengan email & password${code ? ` (${code})` : ''}.`);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handlePasswordReset = async (email: string) => {
    setIsSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase());
      setAuthNotice(
        'Permintaan reset password diproses. Jika email terdaftar, silakan periksa kotak masuk atau folder spam email Anda.'
      );
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code || '')
          : '';
      if (code === 'auth/invalid-email') {
        setAuthError('Format alamat email tidak valid.');
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Login Email/Password belum diaktifkan di Firebase Console → Authentication → Sign-in method.'
        );
      } else {
        setAuthError(`Gagal mengirim tautan reset password${code ? ` (${code})` : ''}.`);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    setIsSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await sendEmailVerification(auth.currentUser);
      setAuthNotice('Tautan verifikasi email berhasil dikirim ulang. Periksa inbox atau folder spam Anda.');
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code || '')
          : '';
      if (code === 'auth/too-many-requests') {
        setAuthError('Terlalu sering meminta kirim ulang. Tunggu 1 menit lalu coba lagi.');
      } else {
        setAuthError('Gagal mengirim ulang email verifikasi. Silakan coba lagi.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleRecheckVerification = async () => {
    if (!auth.currentUser) return;
    setIsSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      if (auth.currentUser.emailVerified) {
        pendingLoginRedirectRef.current = true;
        setAuthUser(auth.currentUser);
        setAuthRefreshTick((tick) => tick + 1);
      } else {
        setAuthError(
          'Email Anda belum terverifikasi. Klik tautan verifikasi yang dikirim ke inbox email Anda terlebih dahulu.'
        );
      }
    } catch {
      setAuthError('Gagal memeriksa status verifikasi email. Silakan coba lagi.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    pendingLoginRedirectRef.current = true;
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      pendingLoginRedirectRef.current = false;
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code || '')
          : '';
      const msg = err instanceof Error ? err.message : String(err);

      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' || msg.includes('popup-closed-by-user')) {
        return;
      }

      if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'domain ini';
        setAuthError(
          `Domain "${host}" belum didaftarkan di Firebase Authentication. Tambahkan "${host}" di Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
        setAuthError(
          'Popup login Google diblokir oleh browser. Izinkan pop-up untuk situs ini di pengaturan browser lalu klik Masuk dengan Google lagi.'
        );
      } else if (code === 'auth/network-request-failed') {
        setAuthError('Koneksi jaringan terputus saat menghubungi Google Auth. Periksa internet Anda lalu coba lagi.');
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError('Metode login Google belum diaktifkan pada proyek Firebase Authentication.');
      } else if (msg.includes('requests-from-referer') || code === 'auth/api-key-not-valid') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'domain ini';
        setAuthError(
          `Akses API Firebase dibatasi untuk domain "${host}". Periksa pembatasan HTTP Referrer API Key di Google Cloud Console.`
        );
      } else {
        setAuthError(`Gagal masuk dengan Google${code ? ` (${code})` : ''}. Silakan coba lagi.`);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSwitchAccount = async () => {
    pendingLoginRedirectRef.current = false;
    setEnteredAdminSession(false);
    setAuthError(null);
    setAuthNotice(null);
    setResolvedUserAccess(null);
    try {
      await signOut(auth);
    } catch {
      // Ignore sign-out errors before switching account
    }
    await handleGoogleSignIn();
  };

  const handleSignOutToLogin = async () => {
    pendingLoginRedirectRef.current = false;
    setEnteredAdminSession(false);
    setAuthError(null);
    setAuthNotice(null);
    setResolvedUserAccess(null);
    await signOut(auth);
  };

  const handleGoogleSignOut = async () => {
    pendingLoginRedirectRef.current = false;
    setEnteredAdminSession(false);
    setAuthError(null);
    setAuthNotice(null);
    setResolvedUserAccess(null);
    setActiveTab('public-portal');
    await signOut(auth);
  };

  const persistWrite = (promise: Promise<void>) => {
    if (!authUser) return;
    promise.catch((err) => {
      console.error('Gagal menyimpan ke Firestore:', err);
    });
  };

  // Adjust unit filter if role is specific treasurer
  useEffect(() => {
    if (currentUserRole === 'Bendahara Masjid') setSelectedUnitFilter('masjid');
    else if (currentUserRole === 'Bendahara TK') setSelectedUnitFilter('tk');
    else if (currentUserRole === 'Bendahara Pesantren') setSelectedUnitFilter('pesantren');
  }, [currentUserRole]);

  // Calculate total balance across all active transactions
  const totalIn = transactions.filter(t => t.type === 'in').reduce((sum, t) => sum + t.amount, 0);
  const totalOut = transactions.filter(t => t.type === 'out').reduce((sum, t) => sum + t.amount, 0);
  const totalBalance = totalIn - totalOut;

  const isDateInClosedPeriod = (dateOrPeriod?: string): boolean => {
    if (!dateOrPeriod || dateOrPeriod.length < 7) return false;
    const period = dateOrPeriod.slice(0, 7);
    return closedPeriods.some((cp) => cp.period === period);
  };

  const handleSaveTransaction = (trx: Transaction) => {
    if (
      isDateInClosedPeriod(trx.date) ||
      (editingTransaction && isDateInClosedPeriod(editingTransaction.date))
    ) {
      return;
    }

    let enforcedUnit = trx.unit;
    if (currentUserRole === 'Bendahara Masjid') enforcedUnit = 'masjid';
    else if (currentUserRole === 'Bendahara TK') enforcedUnit = 'tk';
    else if (currentUserRole === 'Bendahara Pesantren') enforcedUnit = 'pesantren';

    const finalTrx = { ...trx, unit: enforcedUnit };

    if (editingTransaction) {
      setTransactions(transactions.map(t => t.id === finalTrx.id ? finalTrx : t));
      setEditingTransaction(null);
    } else {
      setTransactions([finalTrx, ...transactions]);
      if (finalTrx.eventId && finalTrx.type === 'in') {
        const targetEv = donationEvents.find(ev => ev.id === finalTrx.eventId);
        if (targetEv) {
          const updatedEv = { ...targetEv, collectedAmount: targetEv.collectedAmount + finalTrx.amount };
          setDonationEvents(donationEvents.map(ev => ev.id === finalTrx.eventId ? updatedEv : ev));
          persistWrite(saveDocument('donationEvents', updatedEv));
        }
      }
    }
    persistWrite(saveDocument('transactions', finalTrx));
  };

  const handleDeleteTransaction = (id: string) => {
    const existing = transactions.find((t) => t.id === id);
    if (existing && isDateInClosedPeriod(existing.date)) return;
    setTransactions(transactions.filter(t => t.id !== id));
    persistWrite(deleteDocument('transactions', id));
  };

  const handleClearTransactions = async () => {
    if (!window.confirm('Apakah Anda yakin ingin mengosongkan seluruh data transaksi, ZISWAF, donatur, dan anggaran di database?')) return;
    
    try {
      setIsLoading(true);
      if (authUser) {
        await Promise.all([
          ...transactions.map(t => deleteDocument('transactions', t.id)),
          ...ziswafList.map(z => deleteDocument('ziswafRecords', z.id)),
          ...donationEvents.map(e => deleteDocument('donationEvents', e.id)),
          ...donors.map(d => deleteDocument('donors', d.id)),
          ...budgets.map(b => deleteDocument('budgetItems', b.id)),
          ...journalAdjustments.map(a => deleteDocument('journalAdjustments', a.id)),
          ...interUnitLoans.map(l => deleteDocument('interUnitLoans', l.id))
        ]);
      }

      setTransactions([]);
      setZiswafList([]);
      setDonationEvents([]);
      setDonors([]);
      setBudgets([]);
      setJournalAdjustments([]);
      setInterUnitLoans([]);

      localStorage.removeItem('al_bilad_transactions');
      localStorage.removeItem('al_bilad_ziswaf');
      localStorage.removeItem('al_bilad_donation_events');
      localStorage.removeItem('al_bilad_donors');
      localStorage.removeItem('al_bilad_budgets');
      localStorage.removeItem('al_bilad_journal_adjustments');
      localStorage.removeItem('al_bilad_inter_unit_loans');

      alert('Semua data transaksi di database berhasil dikosongkan.');
    } catch (e) {
      console.error('Error clearing transactions:', e);
      alert('Terjadi kesalahan saat mengosongkan data.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetToSeed = async () => {
    if (!window.confirm('Muat ulang data awal yayasan ke database?')) return;
    try {
      setIsLoading(true);
      if (authUser) {
        await Promise.all([
          saveDocument('settings', INITIAL_FOUNDATION_SETTINGS, 'main'),
          ...INITIAL_OFFICIALS.map(o => saveDocument('officials', o)),
          ...INITIAL_DIVISIONS.map(d => saveDocument('divisions', d)),
          ...INITIAL_USERS.map(u => saveDocument('users', u)),
          ...INITIAL_USERS.map(u => saveDocument('userAccess', buildUserAccessRecord(u))),
          ...INITIAL_BANK_ACCOUNTS.map(ba => saveDocument('bankAccounts', ba)),
          ...INITIAL_BRANCHES.map(br => saveDocument('branches', br)),
          ...INITIAL_TRANSACTIONS.map(t => saveDocument('transactions', t)),
          ...INITIAL_BUDGETS.map(b => saveDocument('budgetItems', b)),
          ...INITIAL_DONORS.map(d => saveDocument('donors', d)),
          ...INITIAL_ZISWAF.map(z => saveDocument('ziswafRecords', z)),
          ...INITIAL_DONATION_EVENTS.map(e => saveDocument('donationEvents', e)),
          ...INITIAL_COA_ACCOUNTS.map(c => saveDocument('chartOfAccounts', c)),
          ...UNITS_DATA.map(u => saveDocument('units', u))
        ]);
      }
      
      setSettings(INITIAL_FOUNDATION_SETTINGS);
      setOfficials(INITIAL_OFFICIALS);
      setDivisions(INITIAL_DIVISIONS);
      setUsers(INITIAL_USERS);
      setBankAccounts(INITIAL_BANK_ACCOUNTS);
      setBranches(INITIAL_BRANCHES);
      setCoaAccounts(INITIAL_COA_ACCOUNTS);
      setUnits(UNITS_DATA);
      setTransactions(INITIAL_TRANSACTIONS);
      setBudgets(INITIAL_BUDGETS);
      setDonors(INITIAL_DONORS);
      setZiswafList(INITIAL_ZISWAF);
      setDonationEvents(INITIAL_DONATION_EVENTS);
      alert('Data awal yayasan berhasil dimuat ulang ke database.');
    } catch (e) {
      console.error('Error resetting seed data:', e);
      alert('Terjadi kesalahan saat memuat ulang data awal.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleImportTransactions = (newTrx: Transaction[]) => {
    const allowedTrx = newTrx.filter((t) => !isDateInClosedPeriod(t.date));
    if (allowedTrx.length === 0) return;
    setTransactions((prev) => [...allowedTrx, ...prev]);
    persistWrite(saveDocumentsBatch('transactions', allowedTrx));
  };

  const handleUpdateTransaction = (trx: Transaction) => {
    const existing = transactions.find((t) => t.id === trx.id);
    if (
      isDateInClosedPeriod(trx.date) ||
      (existing && isDateInClosedPeriod(existing.date))
    ) {
      return;
    }
    setTransactions((prev) => prev.map((t) => (t.id === trx.id ? trx : t)));
    persistWrite(saveDocument('transactions', trx));
  };

  const handleEditTransaction = (trx: Transaction) => {
    if (isDateInClosedPeriod(trx.date)) return;
    setEditingTransaction(trx);
    setActiveTab('add-transaction');
  };

  const handleSaveBudget = (bg: Budget) => {
    setBudgets((prev) =>
      prev.some((item) => item.id === bg.id)
        ? prev.map((item) => (item.id === bg.id ? bg : item))
        : [bg, ...prev]
    );
    persistWrite(saveDocument('budgetItems', bg));
  };

  const handleDeleteBudget = (id: string) => {
    setBudgets((prev) => prev.filter((b) => b.id !== id));
    persistWrite(deleteDocument('budgetItems', id));
  };

  const handleAddDonor = (donor: Donor) => {
    setDonors([donor, ...donors]);
    persistWrite(saveDocument('donors', donor));
  };

  const handleAddZiswaf = (item: ZiswafRecord) => {
    setZiswafList([item, ...ziswafList]);
    persistWrite(saveDocument('ziswafRecords', item));
  };

  const handleDeleteZiswaf = (id: string) => {
    setZiswafList(ziswafList.filter(z => z.id !== id));
    persistWrite(deleteDocument('ziswafRecords', id));
  };

  const handleAddDonationEvent = (evt: DonationEvent) => {
    setDonationEvents([evt, ...donationEvents]);
    persistWrite(saveDocument('donationEvents', evt));
  };

  const handleDeleteDonationEvent = (id: string) => {
    setDonationEvents(donationEvents.filter(e => e.id !== id));
    persistWrite(deleteDocument('donationEvents', id));
  };

  const handleSaveCoaAccount = (acc: CoaAccount) => {
    setCoaAccounts((prev) => {
      const exists = prev.some((item) => item.id === acc.id);
      return exists ? prev.map((item) => (item.id === acc.id ? acc : item)) : [acc, ...prev];
    });
    persistWrite(saveDocument('chartOfAccounts', acc));
  };

  const handleDeleteCoaAccount = (id: string) => {
    setCoaAccounts((prev) => prev.filter((item) => item.id !== id));
    persistWrite(deleteDocument('chartOfAccounts', id));
  };

  const handleSaveUnit = (updatedUnit: UnitInfo) => {
    setUnits((prev) => prev.map((u) => (u.id === updatedUnit.id ? updatedUnit : u)));
    persistWrite(saveDocument('units', updatedUnit));
  };

  const handleSaveAsset = (asset: FixedAsset) => {
    setAssets((prev) =>
      prev.some((a) => a.id === asset.id)
        ? prev.map((a) => (a.id === asset.id ? asset : a))
        : [asset, ...prev]
    );
    persistWrite(saveDocument('assets', asset));
  };

  const handleDeleteAsset = (id: string) => {
    setAssets((prev) => prev.filter((a) => a.id !== id));
    persistWrite(deleteDocument('assets', id));
  };

  const handleSaveAdjustment = (adj: JournalAdjustment) => {
    const existing = journalAdjustments.find((item) => item.id === adj.id);
    if (
      isDateInClosedPeriod(adj.period) ||
      isDateInClosedPeriod(adj.date) ||
      (existing &&
        (isDateInClosedPeriod(existing.period) || isDateInClosedPeriod(existing.date)))
    ) {
      return;
    }
    setJournalAdjustments((prev) =>
      prev.some((item) => item.id === adj.id)
        ? prev.map((item) => (item.id === adj.id ? adj : item))
        : [adj, ...prev]
    );
    persistWrite(saveDocument('journalAdjustments', adj));
  };

  const handleDeleteAdjustment = (id: string) => {
    const existing = journalAdjustments.find((item) => item.id === id);
    if (
      existing &&
      (isDateInClosedPeriod(existing.period) || isDateInClosedPeriod(existing.date))
    ) {
      return;
    }
    setJournalAdjustments((prev) => prev.filter((item) => item.id !== id));
    persistWrite(deleteDocument('journalAdjustments', id));
  };

  const handleSaveInterUnitLoan = (loan: InterUnitLoan) => {
    const existing = interUnitLoans.find((item) => item.id === loan.id);
    if (!existing) {
      if (isDateInClosedPeriod(loan.date)) return;
    } else {
      const coreChanged =
        existing.date !== loan.date ||
        existing.principalAmount !== loan.principalAmount ||
        existing.lenderUnit !== loan.lenderUnit ||
        existing.borrowerUnit !== loan.borrowerUnit ||
        existing.lenderCashCoaCode !== loan.lenderCashCoaCode ||
        existing.borrowerCashCoaCode !== loan.borrowerCashCoaCode;
      if (
        coreChanged &&
        (isDateInClosedPeriod(existing.date) || isDateInClosedPeriod(loan.date))
      ) {
        return;
      }
      const existingRepMap = new Map(existing.repayments.map((r) => [r.id, r]));
      const nextRepMap = new Map(loan.repayments.map((r) => [r.id, r]));
      for (const rep of loan.repayments) {
        const prevRep = existingRepMap.get(rep.id);
        if (
          (!prevRep || prevRep.date !== rep.date || prevRep.amount !== rep.amount) &&
          (isDateInClosedPeriod(rep.date) || (prevRep && isDateInClosedPeriod(prevRep.date)))
        ) {
          return;
        }
      }
      for (const prevRep of existing.repayments) {
        if (!nextRepMap.has(prevRep.id) && isDateInClosedPeriod(prevRep.date)) {
          return;
        }
      }
    }
    setInterUnitLoans((prev) =>
      prev.some((item) => item.id === loan.id)
        ? prev.map((item) => (item.id === loan.id ? loan : item))
        : [loan, ...prev]
    );
    persistWrite(saveDocument('interUnitLoans', loan));
  };

  const handleDeleteInterUnitLoan = (id: string) => {
    const existing = interUnitLoans.find((item) => item.id === id);
    if (
      existing &&
      (isDateInClosedPeriod(existing.date) ||
        existing.repayments.some((r) => isDateInClosedPeriod(r.date)))
    ) {
      return;
    }
    setInterUnitLoans((prev) => prev.filter((item) => item.id !== id));
    persistWrite(deleteDocument('interUnitLoans', id));
  };

  const handleSyncAllCoaToFirestore = async (): Promise<{ ok: boolean; count: number; error?: string }> => {
    if (!authUser) {
      return { ok: false, count: 0, error: 'Silakan masuk dengan akun Google administrator terlebih dahulu.' };
    }
    try {
      await saveDocumentsBatch('chartOfAccounts', coaAccounts);
      return { ok: true, count: coaAccounts.length };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        ok: false,
        count: 0,
        error: msg.includes('Missing or insufficient permissions')
          ? 'Akun Google Anda tidak memiliki izin tulis ke Firestore.'
          : 'Terjadi kesalahan saat menyimpan COA ke Firestore.',
      };
    }
  };

  const handleSyncAllUsersToAccess = async (): Promise<{ ok: boolean; count: number; error?: string }> => {
    if (!authUser) {
      return { ok: false, count: 0, error: 'Silakan masuk dengan akun Super Admin terlebih dahulu.' };
    }
    try {
      const normalizedUsers = users.map((u) => ({
        ...u,
        email: u.email.trim().toLowerCase(),
      }));
      await saveDocumentsBatch('users', normalizedUsers);
      await saveDocumentsBatch(
        'userAccess',
        normalizedUsers.map((u) => buildUserAccessRecord(u))
      );
      return { ok: true, count: normalizedUsers.length };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        ok: false,
        count: 0,
        error: msg.includes('Missing or insufficient permissions')
          ? 'Hanya Super Admin yang memiliki izin menyinkronkan Master User ke Cloud Firestore.'
          : 'Terjadi kesalahan saat menyinkronkan daftar user ke Firestore.',
      };
    }
  };

  const isSuperAdminAccount = Boolean(
    authUser?.email &&
      (BOOTSTRAPPED_ADMIN_EMAILS.includes(authUser.email.trim().toLowerCase()) ||
        resolvedUserAccess?.role === 'Super Admin')
  );

  const handleLockPeriod = (period: string, notes?: string) => {
    if (!isSuperAdminAccount) return;
    const cleanPeriod = period.trim().slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(cleanPeriod)) return;
    const record: ClosedPeriod = {
      id: `PERIOD-${cleanPeriod}`,
      period: cleanPeriod,
      closedAt: new Date().toISOString().split('T')[0],
      closedBy: authUser?.email || currentUserRole,
      ...(notes?.trim() ? { notes: notes.trim() } : {}),
    };
    setClosedPeriods((prev) => {
      const next = prev.some((cp) => cp.period === cleanPeriod)
        ? prev.map((cp) => (cp.period === cleanPeriod ? record : cp))
        : [record, ...prev];
      return next.sort((a, b) => b.period.localeCompare(a.period));
    });
    persistWrite(saveDocument('closedPeriods', record));
  };

  const handleUnlockPeriod = (period: string) => {
    if (!isSuperAdminAccount) return;
    const existing = closedPeriods.find((cp) => cp.period === period);
    const targetId = existing?.id || `PERIOD-${period}`;
    setClosedPeriods((prev) => prev.filter((cp) => cp.period !== period));
    persistWrite(deleteDocument('closedPeriods', targetId));
  };

  const handleAdminActivateUserAccount = async (
    targetUser: SystemUser,
    initialPassword: string
  ): Promise<{ ok: boolean; message: string }> => {
    if (!authUser || !isSuperAdminAccount) {
      return {
        ok: false,
        message: 'Hanya Super Admin yang berwenang mengaktivasi akun login baru.',
      };
    }

    const normalizedEmail = targetUser.email.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      return { ok: false, message: 'Alamat email user tidak valid.' };
    }
    if (initialPassword.length < 6) {
      return { ok: false, message: 'Password awal minimal 6 karakter.' };
    }

    try {
      const provision = await provisionUserAuthAccount(normalizedEmail, initialPassword);

      const activatedUser: SystemUser = {
        ...targetUser,
        email: normalizedEmail,
        status: 'Aktif',
        authUid: provision.uid,
      };
      setUsers((prev) => prev.map((usr) => (usr.id === activatedUser.id ? activatedUser : usr)));
      await Promise.all([
        saveDocument('users', activatedUser),
        saveDocument('userAccess', buildUserAccessRecord(activatedUser)),
      ]);

      const senderAddress = `noreply@${firebaseAuthDomain}`;
      const actionLabel =
        provision.mode === 'linked_existing'
          ? `Akun login ${activatedUser.name} (${normalizedEmail}) berhasil ditautkan & diaktifkan langsung oleh Super Admin.`
          : `Akun login ${activatedUser.name} (${normalizedEmail}) berhasil diaktivasi oleh Super Admin.`;

      let emailNote = '';
      if (provision.alreadyEmailVerified) {
        emailNote = ' Email sudah berstatus terverifikasi — user bisa langsung login sekarang.';
      } else if (provision.verificationEmailSent) {
        emailNote = ` User sudah bisa LANGSUNG LOGIN memakai email & password ini tanpa menunggu email. (Email verifikasi opsional juga telah dipicu dari ${senderAddress}; jika tidak muncul di Kotak Masuk, cek folder Spam/Promosi.)`;
      } else {
        emailNote = ` User sudah bisa LANGSUNG LOGIN memakai email & password ini tanpa menunggu email. (Catatan: email verifikasi Firebase tidak terkirim${provision.verificationEmailError ? ` [${provision.verificationEmailError}]` : ''}, namun tidak menghalangi login karena akun sudah disahkan Super Admin.)`;
      }

      return {
        ok: true,
        message: `${actionLabel}${emailNote}`,
      };
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code || '')
          : '';
      if (code === 'auth/email-already-in-use-wrong-password' || code === 'auth/email-already-in-use') {
        return {
          ok: false,
          message: `Email ${normalizedEmail} sudah pernah terdaftar di Firebase Auth dengan password lain. Masukkan password yang sama seperti saat aktivasi sebelumnya untuk menautkan akun ini secara langsung, atau klik tombol Kirim Link Reset Password (ikon surat).`,
        };
      }
      if (code === 'auth/operation-not-allowed') {
        return {
          ok: false,
          message:
            'Provider Email/Password belum diaktifkan di Firebase Console → Authentication → Sign-in method.',
        };
      }
      if (code === 'auth/weak-password') {
        return { ok: false, message: 'Password awal terlalu lemah. Gunakan minimal 6 karakter.' };
      }
      if (code === 'auth/invalid-email') {
        return { ok: false, message: 'Format email user tidak valid.' };
      }
      return {
        ok: false,
        message: `Gagal mengaktivasi akun${code ? ` (${code})` : ''}. Pastikan koneksi stabil dan coba lagi.`,
      };
    }
  };

  const handleAdminSendPasswordReset = async (
    email: string
  ): Promise<{ ok: boolean; message: string }> => {
    if (!authUser || !isSuperAdminAccount) {
      return {
        ok: false,
        message: 'Hanya Super Admin yang dapat mengirim tautan reset password dari Master User.',
      };
    }
    const normalizedEmail = email.trim().toLowerCase();
    try {
      await sendPasswordResetEmail(auth, normalizedEmail);
      return {
        ok: true,
        message: `Tautan reset password telah dikirim ke ${normalizedEmail}.`,
      };
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code || '')
          : '';
      if (code === 'auth/operation-not-allowed') {
        return {
          ok: false,
          message:
            'Provider Email/Password belum diaktifkan di Firebase Console → Authentication → Sign-in method.',
        };
      }
      return {
        ok: false,
        message: `Gagal mengirim reset password${code ? ` (${code})` : ''}.`,
      };
    }
  };

  const handleMarkNotificationRead = (id: string) => {
    setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-emerald-950 flex flex-col items-center justify-center text-white p-6">
        <div className="w-16 h-16 rounded-2xl bg-amber-500 flex items-center justify-center text-emerald-950 text-3xl font-black mb-4 animate-bounce shadow-xl">
          🕌
        </div>
        <h2 className="text-xl font-bold font-serif mb-2">{settings.name || 'Yayasan Masjid Al Bilad'}</h2>
        <p className="text-emerald-300 text-sm animate-pulse">Menyiapkan Portal Sistem...</p>
      </div>
    );
  }

  const isProvisionedAccessActive = Boolean(
    authUser &&
      resolvedUserAccess &&
      resolvedUserAccess.status === 'Aktif' &&
      resolvedUserAccess.authUid &&
      resolvedUserAccess.authUid === authUser.uid
  );

  const isEffectiveEmailVerified =
    Boolean(authUser?.emailVerified) || isProvisionedAccessActive;

  const isAdminSessionActive =
    enteredAdminSession && Boolean(authUser) && isEffectiveEmailVerified && !authError;

  // 1. Public Portal Landing Page (full-bleed entry point)
  if (activeTab === 'public-portal') {
    return (
      <div className={`min-h-screen font-sans antialiased selection:bg-emerald-600 selection:text-white ${darkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
        <PublicPortalView
          donationEvents={donationEvents}
          onPublicDonationSubmit={(trx, donor) => {
            handleSaveTransaction(trx);
            handleAddDonor(donor);
          }}
          onOpenLogin={() => setActiveTab('login')}
          onSwitchToAdmin={() => setActiveTab('dashboard')}
          isAdminSessionActive={isAdminSessionActive}
          bankAccounts={bankAccounts}
          settings={settings}
          units={units}
        />
      </div>
    );
  }

  // 2. Dedicated Pengurus & Admin Login Page (or unauthenticated access to admin tabs)
  if (activeTab === 'login' || !isAdminSessionActive) {
    return (
      <div className={`min-h-screen font-sans antialiased selection:bg-emerald-600 selection:text-white ${darkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
        <LoginView
          settings={settings}
          authUserEmail={authUser?.email}
          authEmailVerified={isEffectiveEmailVerified}
          resolvedUserAccess={resolvedUserAccess}
          isSuperAdminAccount={isSuperAdminAccount}
          authError={authError}
          authNotice={authNotice}
          isSigningIn={isSigningIn}
          isVerifyingAccess={Boolean(authUser) && isLoading}
          selectedRole={currentUserRole}
          onSelectRole={setCurrentUserRole}
          onEmailSignIn={handleEmailSignIn}
          onPasswordReset={handlePasswordReset}
          onResendVerification={handleResendVerification}
          onRecheckVerification={handleRecheckVerification}
          onGoogleSignIn={handleGoogleSignIn}
          onContinueWithSession={() => {
            setEnteredAdminSession(true);
            setActiveTab('dashboard');
          }}
          onSwitchAccount={handleSwitchAccount}
          onSignOutAccount={handleSignOutToLogin}
          onBackToPortal={() => setActiveTab('public-portal')}
          onClearMessages={() => {
            setAuthError(null);
            setAuthNotice(null);
          }}
        />
      </div>
    );
  }

  // 3. Loading state for heavy admin cloud operations (e.g., reset/clear database)
  if (isLoading) {
    return (
      <div className="min-h-screen bg-emerald-950 flex flex-col items-center justify-center text-white p-6">
        <div className="w-16 h-16 rounded-2xl bg-amber-500 flex items-center justify-center text-emerald-950 text-3xl font-black mb-4 animate-bounce shadow-xl">
          🕌
        </div>
        <h2 className="text-xl font-bold font-serif mb-2">{settings.name || 'Yayasan Masjid Al Bilad'}</h2>
        <p className="text-emerald-300 text-sm animate-pulse">Menghubungkan ke Database Cloud...</p>
      </div>
    );
  }

  return (
    <div className={`min-h-screen font-sans antialiased selection:bg-emerald-600 selection:text-white ${darkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {/* Collapsible Sidebar + Top Bar Workspace Shell */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        selectedUnitFilter={selectedUnitFilter}
        setSelectedUnitFilter={setSelectedUnitFilter}
        onOpenAddModal={() => {
          setEditingTransaction(null);
          setActiveTab('add-transaction');
        }}
        totalBalance={totalBalance}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        currentUserRole={currentUserRole}
        setCurrentUserRole={setCurrentUserRole}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        logoUrl={settings.logoUrl}
        foundationName={settings.name}
        authUserEmail={authUser?.email}
        isSuperAdmin={isSuperAdminAccount}
        onSignIn={handleGoogleSignIn}
        onSignOut={handleGoogleSignOut}
        units={units}
      >
        {activeTab === 'dashboard' && (
          <Dashboard
            transactions={transactions}
            adjustments={journalAdjustments}
            interUnitLoans={interUnitLoans}
            coaAccounts={coaAccounts}
            closedPeriods={closedPeriods}
            units={units}
            selectedUnitFilter={selectedUnitFilter}
            setActiveTab={setActiveTab}
            onOpenAddModal={() => {
              setEditingTransaction(null);
              setActiveTab('add-transaction');
            }}
            onSelectTransaction={(trx) => setSelectedReceiptTransaction(trx)}
          />
        )}

        {activeTab === 'transactions' && (
          <TransactionsView
            transactions={transactions}
            coaAccounts={coaAccounts}
            closedPeriods={closedPeriods}
            selectedUnitFilter={selectedUnitFilter}
            onOpenAddModal={() => {
              setEditingTransaction(null);
              setActiveTab('add-transaction');
            }}
            onEditTransaction={handleEditTransaction}
            onUpdateTransaction={handleUpdateTransaction}
            onDeleteTransaction={handleDeleteTransaction}
            onSelectTransaction={(trx) => setSelectedReceiptTransaction(trx)}
            onImportTransactions={handleImportTransactions}
          />
        )}

        {activeTab === 'inter-unit-loans' && (
          <InterUnitLoansView
            loans={interUnitLoans}
            transactions={transactions}
            adjustments={journalAdjustments}
            coaAccounts={coaAccounts}
            closedPeriods={closedPeriods}
            units={units}
            selectedUnitFilter={selectedUnitFilter}
            settings={settings}
            currentUserEmail={authUser?.email}
            onSaveLoan={handleSaveInterUnitLoan}
            onDeleteLoan={handleDeleteInterUnitLoan}
            onNavigateToLedger={(accountCode) => {
              if (accountCode) setSelectedLedgerAccountCode(accountCode);
              setActiveTab('general-ledger');
            }}
          />
        )}

        {activeTab === 'adjustments' && (
          <AdjustmentView
            adjustments={journalAdjustments}
            transactions={transactions}
            coaAccounts={coaAccounts}
            assets={assets}
            units={units}
            selectedUnitFilter={selectedUnitFilter}
            settings={settings}
            currentUserEmail={authUser?.email}
            closedPeriods={closedPeriods}
            isSuperAdmin={isSuperAdminAccount}
            onLockPeriod={handleLockPeriod}
            onUnlockPeriod={handleUnlockPeriod}
            onSaveAdjustment={handleSaveAdjustment}
            onDeleteAdjustment={handleDeleteAdjustment}
            onNavigateToLedger={(accountCode) => {
              if (accountCode) setSelectedLedgerAccountCode(accountCode);
              setActiveTab('general-ledger');
            }}
          />
        )}

        {activeTab === 'general-ledger' && (
          <GeneralLedgerView
            transactions={transactions}
            adjustments={journalAdjustments}
            interUnitLoans={interUnitLoans}
            coaAccounts={coaAccounts}
            selectedUnitFilter={selectedUnitFilter}
            settings={settings}
            onSelectTransaction={(trx) => setSelectedReceiptTransaction(trx)}
            onOpenAdjustments={() => setActiveTab('adjustments')}
            onOpenInterUnitLoans={() => setActiveTab('inter-unit-loans')}
            initialAccountCode={selectedLedgerAccountCode}
          />
        )}

        {activeTab === 'coa-consolidation' && (
          <CoaConsolidationView
            coaAccounts={coaAccounts}
            transactions={transactions}
            adjustments={journalAdjustments}
            interUnitLoans={interUnitLoans}
            selectedUnitFilter={selectedUnitFilter}
            settings={settings}
            onSaveCoaAccount={handleSaveCoaAccount}
            onDeleteCoaAccount={handleDeleteCoaAccount}
            onSyncAllCoaToFirestore={handleSyncAllCoaToFirestore}
            onNavigateToLedger={(accountCode) => {
              setSelectedLedgerAccountCode(accountCode);
              setActiveTab('general-ledger');
            }}
          />
        )}

        {activeTab === 'add-transaction' && (
          <TransactionFormView
            onSave={handleSaveTransaction}
            onCancel={() => {
              setEditingTransaction(null);
              setActiveTab('transactions');
            }}
            initialData={editingTransaction}
            donationEvents={donationEvents}
            coaAccounts={coaAccounts}
            closedPeriods={closedPeriods}
          />
        )}

        {activeTab === 'ziswaf' && (
          <ZiswafView
            ziswafList={ziswafList}
            onAddZiswaf={handleAddZiswaf}
            onDeleteZiswaf={handleDeleteZiswaf}
          />
        )}

        {activeTab === 'events' && (
          <DonationEventsView
            events={donationEvents}
            onAddEvent={handleAddDonationEvent}
            onDeleteEvent={handleDeleteDonationEvent}
            transactions={transactions}
          />
        )}

        {activeTab === 'units' && (
          <UnitsView
            units={units}
            transactions={transactions}
            onSaveUnit={handleSaveUnit}
            onSelectUnitFilter={(unit) => setSelectedUnitFilter(unit)}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'assets' && (
          <AssetsView
            assets={assets}
            units={units}
            coaAccounts={coaAccounts}
            settings={settings}
            selectedUnitFilter={selectedUnitFilter}
            onSaveAsset={handleSaveAsset}
            onDeleteAsset={handleDeleteAsset}
          />
        )}

        {activeTab === 'budget' && (
          <BudgetView
            budgets={budgets}
            transactions={transactions}
            coaAccounts={coaAccounts}
            units={units}
            selectedUnitFilter={selectedUnitFilter}
            onSaveBudget={handleSaveBudget}
            onDeleteBudget={handleDeleteBudget}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            transactions={transactions}
            adjustments={journalAdjustments}
            interUnitLoans={interUnitLoans}
            coaAccounts={coaAccounts}
            units={units}
            settings={settings}
            officials={officials}
            selectedUnitFilter={selectedUnitFilter}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView
            transactions={transactions}
            budgets={budgets}
            coaAccounts={coaAccounts}
            units={units}
            donors={donors}
            ziswafList={ziswafList}
            settings={settings}
            selectedUnitFilter={selectedUnitFilter}
            onOpenAddModal={() => {
              setEditingTransaction(null);
              setActiveTab('add-transaction');
            }}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === 'donors' && (
          <DonorsView donors={donors} onAddDonor={handleAddDonor} />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            onSaveSettings={(s) => {
              setSettings(s);
              persistWrite(saveDocument('settings', s, 'main'));
            }}
            officials={officials}
            onSaveOfficial={(off) => {
              setOfficials((prev) =>
                prev.some((o) => o.id === off.id)
                  ? prev.map((o) => (o.id === off.id ? off : o))
                  : [off, ...prev]
              );
              persistWrite(saveDocument('officials', off));
            }}
            onDeleteOfficial={(id) => {
              setOfficials((prev) => prev.filter((o) => o.id !== id));
              persistWrite(deleteDocument('officials', id));
            }}
            divisions={divisions}
            onSaveDivision={(div) => {
              setDivisions((prev) =>
                prev.some((d) => d.id === div.id)
                  ? prev.map((d) => (d.id === div.id ? div : d))
                  : [div, ...prev]
              );
              persistWrite(saveDocument('divisions', div));
            }}
            onDeleteDivision={(id) => {
              setDivisions((prev) => prev.filter((d) => d.id !== id));
              persistWrite(deleteDocument('divisions', id));
            }}
            users={users}
            onSaveUser={(u) => {
              const normalizedEmail = u.email.trim().toLowerCase();
              const previousUser = users.find((usr) => usr.id === u.id);
              const emailUnchanged =
                Boolean(previousUser) &&
                previousUser!.email.trim().toLowerCase() === normalizedEmail;
              const preservedAuthUid = emailUnchanged
                ? u.authUid || previousUser?.authUid
                : undefined;

              const cleanedUser: SystemUser = {
                ...u,
                email: normalizedEmail,
                ...(preservedAuthUid ? { authUid: preservedAuthUid } : {}),
              };
              if (!preservedAuthUid) {
                delete cleanedUser.authUid;
              }

              setUsers((prev) =>
                prev.some((usr) => usr.id === cleanedUser.id)
                  ? prev.map((usr) => (usr.id === cleanedUser.id ? cleanedUser : usr))
                  : [cleanedUser, ...prev]
              );
              persistWrite(saveDocument('users', cleanedUser));
              persistWrite(saveDocument('userAccess', buildUserAccessRecord(cleanedUser)));
              if (
                previousUser &&
                previousUser.email.trim().toLowerCase() !== cleanedUser.email
              ) {
                persistWrite(
                  deleteDocument('userAccess', normalizeUserEmailKey(previousUser.email))
                );
              }
            }}
            onDeleteUser={(id) => {
              const targetUser = users.find((u) => u.id === id);
              setUsers((prev) => prev.filter((u) => u.id !== id));
              persistWrite(deleteDocument('users', id));
              if (targetUser?.email) {
                persistWrite(
                  deleteDocument('userAccess', normalizeUserEmailKey(targetUser.email))
                );
              }
            }}
            onSyncUsersToAccess={handleSyncAllUsersToAccess}
            onActivateUserAccount={handleAdminActivateUserAccount}
            onSendUserPasswordReset={handleAdminSendPasswordReset}
            isSuperAdmin={isSuperAdminAccount}
            bankAccounts={bankAccounts}
            onSaveBankAccount={(acc) => {
              setBankAccounts((prev) =>
                prev.some((a) => a.id === acc.id)
                  ? prev.map((a) => (a.id === acc.id ? acc : a))
                  : [acc, ...prev]
              );
              persistWrite(saveDocument('bankAccounts', acc));
            }}
            onDeleteBankAccount={(id) => {
              setBankAccounts((prev) => prev.filter((a) => a.id !== id));
              persistWrite(deleteDocument('bankAccounts', id));
            }}
            branches={branches}
            onSaveBranch={(br) => {
              setBranches((prev) =>
                prev.some((b) => b.id === br.id)
                  ? prev.map((b) => (b.id === br.id ? br : b))
                  : [br, ...prev]
              );
              persistWrite(saveDocument('branches', br));
            }}
            onDeleteBranch={(id) => {
              setBranches((prev) => prev.filter((b) => b.id !== id));
              persistWrite(deleteDocument('branches', id));
            }}
            onClearTransactions={handleClearTransactions}
            onResetToSeed={handleResetToSeed}
          />
        )}
      </Navbar>

      {/* Modals */}
      <ReceiptModal
        transaction={selectedReceiptTransaction}
        onClose={() => setSelectedReceiptTransaction(null)}
      />
    </div>
  );
}
