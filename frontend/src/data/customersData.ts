export interface CustomerLoan {
    id: string;
    status: 'Active' | 'Settled';
    balance: string;
    subtitle: string;
    footerNote?: string;
  }
  
  export interface CustomerPayment {
    date: string;
    title: string;
    receiptId: string;
    amount: string;
  }
  
  export interface CustomerProfile {
    id: string;
    initials: string;
    name: string;
    nic: string;
    mobile: string;
    email: string;
    street: string;
    city: string;
    district: string;
    registeredDate: string;
    branch: string;
    activeLoans: number;
    maxLoans: number;
    currentBalance: string;
    latestLoan: string;
    excludedNote?: string;
    loans: CustomerLoan[];
    recentPayments: CustomerPayment[];
  }
  
  export const INITIAL_CUSTOMERS: CustomerProfile[] = [
    {
      id: 'CUS-001',
      initials: 'NP',
      name: 'Nimal Perera',
      nic: '198512345678',
      mobile: '077 234 5678',
      email: 'nimal.perera@gmail.com',
      street: '24, Temple Road',
      city: 'Maharagama',
      district: 'Colombo',
      registeredDate: '31 Aug 2026',
      branch: 'Colombo',
      activeLoans: 1,
      maxLoans: 2,
      currentBalance: 'LKR 48,000',
      latestLoan: 'LN-1048',
      excludedNote: 'Settled loan LN-1043 is excluded.',
      loans: [
        {
          id: 'LN-1048',
          status: 'Active',
          balance: 'LKR 48,000',
          subtitle: 'Outstanding balance',
        },
        {
          id: 'LN-1043',
          status: 'Settled',
          balance: 'LKR 0',
          subtitle: 'Excluded from active-loan limit',
          footerNote: 'Total repaid: LKR 22,000',
        },
      ],
      recentPayments: [
        { date: '21 OCT', title: 'Cash collection', receiptId: 'RCP-1021-01', amount: 'LKR 1,200' },
        { date: '20 OCT', title: 'Cash collection', receiptId: 'RCP-1020-01', amount: 'LKR 1,200' },
        { date: '19 OCT', title: 'Cash collection', receiptId: 'RCP-1019-01', amount: 'LKR 1,200' },
      ],
    },
    {
      id: 'CUS-002',
      initials: 'KJ',
      name: 'Kumari Jayasinghe',
      nic: '199062345679',
      mobile: '071 345 6789',
      email: 'kumari.j@gmail.com',
      street: '112, High Level Road',
      city: 'Nugegoda',
      district: 'Colombo',
      registeredDate: '04 Sep 2026',
      branch: 'Colombo',
      activeLoans: 1,
      maxLoans: 2,
      currentBalance: 'LKR 24,750',
      latestLoan: 'LN-1047',
      loans: [
        {
          id: 'LN-1047',
          status: 'Active',
          balance: 'LKR 24,750',
          subtitle: 'Outstanding balance',
        },
      ],
      recentPayments: [
        { date: '20 OCT', title: 'Cash collection', receiptId: 'RCP-1020-04', amount: 'LKR 1,500' },
      ],
    },
    {
      id: 'CUS-003',
      initials: 'MR',
      name: 'Mohamed Rizwan',
      nic: '198823456789',
      mobile: '077 456 7890',
      email: 'm.rizwan@gmail.com',
      street: '45, Station Road',
      city: 'Dehiwala',
      district: 'Colombo',
      registeredDate: '12 Sep 2026',
      branch: 'Colombo',
      activeLoans: 1,
      maxLoans: 2,
      currentBalance: 'LKR 94,900',
      latestLoan: 'LN-1046',
      loans: [
        {
          id: 'LN-1046',
          status: 'Active',
          balance: 'LKR 94,900',
          subtitle: 'Outstanding balance',
        },
      ],
      recentPayments: [],
    },
    {
      id: 'CUS-004',
      initials: 'SS',
      name: 'Sanduni Silva',
      nic: '199556789012',
      mobile: '076 567 8901',
      email: 'sanduni.silva@gmail.com',
      street: '18, Pannipitiya Road',
      city: 'Kottawa',
      district: 'Colombo',
      registeredDate: '19 Sep 2026',
      branch: 'Colombo',
      activeLoans: 1,
      maxLoans: 2,
      currentBalance: 'LKR 11,000',
      latestLoan: 'LN-1045',
      loans: [
        {
          id: 'LN-1045',
          status: 'Active',
          balance: 'LKR 11,000',
          subtitle: 'Outstanding balance',
        },
      ],
      recentPayments: [
        { date: '21 OCT', title: 'Cash collection', receiptId: 'RCP-1021-02', amount: 'LKR 1,100' },
      ],
    },
    {
      id: 'CUS-005',
      initials: 'SF',
      name: 'Sunil Fernando',
      nic: '197834567890',
      mobile: '072 678 9012',
      email: 'sunil.fernando@gmail.com',
      street: '9, Galle Road',
      city: 'Moratuwa',
      district: 'Colombo',
      registeredDate: '25 Sep 2026',
      branch: 'Colombo',
      activeLoans: 1,
      maxLoans: 2,
      currentBalance: 'LKR 39,000',
      latestLoan: 'LN-1044',
      loans: [
        {
          id: 'LN-1044',
          status: 'Active',
          balance: 'LKR 39,000',
          subtitle: 'Outstanding balance',
        },
      ],
      recentPayments: [
        { date: '21 OCT', title: 'Cash collection', receiptId: 'RCP-1021-03', amount: 'LKR 1,000' },
      ],
    },
  ];