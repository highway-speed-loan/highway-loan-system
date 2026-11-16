import React, { useMemo, useState } from 'react';
import { Link } from 'react-router';
import './Customers.css';

interface CustomerRecord {
  id: string;
  name: string;
  nic: string;
  mobile: string;
  location: string;
  activeLoans: number;
  maxLoans: number;
}

const CUSTOMERS_DATA: CustomerRecord[] = [
  {
    id: 'CUS-001',
    name: 'Nimal Perera',
    nic: '198512345678',
    mobile: '077 234 5678',
    location: 'Maharagama',
    activeLoans: 1,
    maxLoans: 2,
  },
  {
    id: 'CUS-002',
    name: 'Kumari Jayasinghe',
    nic: '199062345679',
    mobile: '071 345 6789',
    location: 'Nugegoda',
    activeLoans: 1,
    maxLoans: 2,
  },
  {
    id: 'CUS-003',
    name: 'Mohamed Rizwan',
    nic: '198823456789',
    mobile: '077 456 7890',
    location: 'Dehiwala',
    activeLoans: 1,
    maxLoans: 2,
  },
  {
    id: 'CUS-004',
    name: 'Sanduni Silva',
    nic: '199556789012',
    mobile: '076 567 8901',
    location: 'Kottawa',
    activeLoans: 1,
    maxLoans: 2,
  },
  {
    id: 'CUS-005',
    name: 'Sunil Fernando',
    nic: '197834567890',
    mobile: '072 678 9012',
    location: 'Moratuwa',
    activeLoans: 1,
    maxLoans: 2,
  },
];

const Customers: React.FC = () => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All customers');

  const visible = useMemo(() => {
    return CUSTOMERS_DATA.filter((customer) => {
      const matchesSearch =
        `${customer.name} ${customer.id} ${customer.nic} ${customer.mobile}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesFilter =
        filter === 'All customers' ||
        (filter === 'With active loans' && customer.activeLoans > 0) ||
        (filter === 'Eligible for 2nd loan' &&
          customer.activeLoans < customer.maxLoans);

      return matchesSearch && matchesFilter;
    });
  }, [search, filter]);

  const activeCustomerCount = CUSTOMERS_DATA.filter(
    (c) => c.activeLoans > 0
  ).length;

  return (
    <main className="content">
      {/* Page Header matching Loans & Dashboard */}
      <div className="page-heading">
        <div>
          <h1>Customers</h1>
          <p className="muted">
            Manage customer records and active loan eligibility.
          </p>
        </div>
        <Link className="primary-button" to="/admin/customers/new">
        <b>＋</b> New borrower
        </Link>
      </div>

      {/* Main Customer Table Card */}
      <section className="card register">
        <div className="filters">
          <input
            className="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="⌕  Search by name, customer ID, NIC or mobile"
          />
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option>All customers</option>
            <option>With active loans</option>
            <option>Eligible for 2nd loan</option>
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>NIC Number</th>
                <th>Mobile</th>
                <th>Location</th>
                <th>Active Loans</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
            {visible.map((customer) => (
                <tr key={customer.id}>
                  <td>
                    <Link
                      to={`/admin/customers/${customer.id}`}
                      style={{ textDecoration: 'none', color: 'inherit' }}
                    >
                      <b>{customer.name}</b>
                      <small>{customer.id}</small>
                    </Link>
                  </td>
                  <td>{customer.nic}</td>
                  <td>{customer.mobile}</td>
                  <td>{customer.location}</td>
                  <td>
                    {customer.activeLoans} / {customer.maxLoans}
                  </td>
                  <td>
                    <Link
                      className="text-button"
                      to={`/admin/customers/${customer.id}/edit`}
                    >
                      Edit →
                    </Link>
                  </td>
                </tr>
              ))}
              {!visible.length && (
                <tr>
                  <td colSpan={6} className="empty-row">
                    No customers match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="register-footer">
          <span>
            Showing {visible.length} of {CUSTOMERS_DATA.length} customers
          </span>
          <span>
            Previous&nbsp;&nbsp;&nbsp; <b>1</b>&nbsp;&nbsp;&nbsp; Next
          </span>
        </div>
      </section>

      {/* Green Eligibility Notice Banner */}
      <div className="cust-eligibility-banner">
        <span className="cust-info-icon">ⓘ</span>
        <div>
          <b>Maximum two active loans per customer</b>
          <p>
            Active loans include overdue loans. A settled loan does not count
            toward the limit. Check eligibility before creating a new loan.
          </p>
        </div>
      </div>

      {/* Bottom Footer Metadata */}
      <div className="cust-bottom-meta">
        <span>
          {CUSTOMERS_DATA.length} registered customers · {activeCustomerCount}{' '}
          with active loans
        </span>
        <span>Customer records are visible to authorized staff only.</span>
      </div>
    </main>
  );
};

export default Customers;