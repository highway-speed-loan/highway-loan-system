export interface PaymentTransaction {
    paymentId: string;
    receiptId: string;
    loanId: string;
    customerId: string;
    customerName: string;
    amount: string;
    numericAmount: number;
    date: string;
    time: string;
    issuedTime: string;
    method: 'Cash' | 'Bank transfer';
    collectedBy: string;
    balanceAfter: string;
    reprintCount: number;
  }
  
  export const INITIAL_PAYMENTS: PaymentTransaction[] = [
    {
      paymentId: 'PAY-1021-03',
      receiptId: 'RCP-1021-03',
      loanId: 'LN-1044',
      customerId: 'CUS-005',
      customerName: 'Sunil Fernando',
      amount: '1,000.00',
      numericAmount: 1000,
      date: '21 Oct 2026',
      time: '16:10',
      issuedTime: '21 Oct 2026 · 16:11',
      method: 'Cash',
      collectedBy: 'Ayesha de Silva',
      balanceAfter: 'LKR 39,000.00',
      reprintCount: 1,
    },
    {
      paymentId: 'PAY-1021-02',
      receiptId: 'RCP-1021-02',
      loanId: 'LN-1045',
      customerId: 'CUS-004',
      customerName: 'Sanduni Silva',
      amount: '1,100.00',
      numericAmount: 1100,
      date: '21 Oct 2026',
      time: '15:45',
      issuedTime: '21 Oct 2026 · 15:46',
      method: 'Cash',
      collectedBy: 'Ayesha de Silva',
      balanceAfter: 'LKR 11,000.00',
      reprintCount: 1,
    },
    {
      paymentId: 'PAY-1021-01',
      receiptId: 'RCP-1021-01',
      loanId: 'LN-1048',
      customerId: 'CUS-001',
      customerName: 'Nimal Perera',
      amount: '1,200.00',
      numericAmount: 1200,
      date: '21 Oct 2026',
      time: '15:20',
      issuedTime: '21 Oct 2026 · 15:21',
      method: 'Cash',
      collectedBy: 'Ayesha de Silva',
      balanceAfter: 'LKR 48,000.00',
      reprintCount: 1,
    },
  ];