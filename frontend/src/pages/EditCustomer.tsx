import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { INITIAL_CUSTOMERS } from '../data/customersData';
import './EditCustomer.css';

const EditCustomer: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id || id === 'new';

  const existing = !isNew
    ? INITIAL_CUSTOMERS.find((c) => c.id === id) || INITIAL_CUSTOMERS[0]
    : null;

  const [fullName, setFullName] = useState(existing?.name || '');
  const [nic, setNic] = useState(existing?.nic || '');
  const [mobile, setMobile] = useState(existing?.mobile || '');
  const [email, setEmail] = useState(existing?.email || '');
  const [street, setStreet] = useState(existing?.street || '');
  const [city, setCity] = useState(existing?.city || '');
  const [district, setDistrict] = useState(existing?.district || 'Colombo');
  const [photoName, setPhotoName] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(isNew ? '/admin/customers' : `/admin/customers/${existing?.id}`);
  };

  return (
    <main className="content">
      {/* Top Breadcrumb Back Link */}
      <div className="edit-cust-crumb">
        <Link to="/admin/customers">← Customers</Link>
        <span> / {isNew ? 'New' : `${existing?.id} / Edit`}</span>
      </div>

      {/* Page Header */}
      <div className="page-heading">
        <div>
          <h1>{isNew ? 'New borrower' : 'Edit customer'}</h1>
          <p className="muted">
            {isNew
              ? 'Register a new customer record and verify identity details.'
              : `Update ${existing?.name}'s contact and identity details.`}
          </p>
        </div>
        {!isNew && <span className="edit-cust-id">{existing?.id}</span>}
      </div>

      {/* 2-Column Form + Eligibility Sidebar */}
      <div className="edit-cust-grid">
        <form className="card edit-cust-form" onSubmit={handleSubmit}>
          <div className="edit-cust-form-head">
            <h2>Customer information</h2>
            <p className="muted">Required fields are marked with an asterisk.</p>
          </div>

          {/* Identity Section */}
          <div className="edit-cust-section">
            <h3>Identity</h3>

            <div className="edit-field">
              <label>Full name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Nimal Perera"
              />
            </div>

            <div className="edit-field-row">
              <div className="edit-field">
                <label>NIC number *</label>
                <input
                  type="text"
                  required
                  value={nic}
                  onChange={(e) => setNic(e.target.value)}
                  placeholder="198512345678"
                />
              </div>

              <div className="edit-field">
                <label>Mobile number *</label>
                <input
                  type="text"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="077 234 5678"
                />
                <small className="muted">Sri Lankan mobile number</small>
              </div>
            </div>

            <div className="edit-photo-box">
              <div className="edit-photo-thumb">
                {photoName ? 'Uploaded' : 'Photo'}
              </div>
              <div className="edit-photo-text">
                <b>Borrower photograph *</b>
                <small>
                  {photoName ||
                    'Capture or upload a clear image for the customer record.'}
                </small>
              </div>
              <label className="secondary-button edit-upload-btn">
                Capture / upload
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) =>
                    setPhotoName(e.target.files?.[0]?.name || '')
                  }
                />
              </label>
            </div>
          </div>

          {/* Contact Section */}
          <div className="edit-cust-section">
            <h3>Contact</h3>
            <div className="edit-field">
              <label>Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />
              <small className="muted">
                Used for overdue reminders after four consecutive missed days.
              </small>
            </div>
          </div>

          {/* Address Section */}
          <div className="edit-cust-section">
            <h3>Address</h3>
            <div className="edit-field">
              <label>Street address *</label>
              <input
                type="text"
                required
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="24, Temple Road"
              />
            </div>

            <div className="edit-field-row">
              <div className="edit-field">
                <label>Town / city *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Maharagama"
                />
              </div>

              <div className="edit-field">
                <label>District *</label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                >
                  <option>Colombo</option>
                  <option>Gampaha</option>
                  <option>Kalutara</option>
                  <option>Kandy</option>
                  <option>Galle</option>
                  <option>Matara</option>
                </select>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="edit-cust-actions">
            <button type="submit" className="primary-button">
              {isNew ? 'Save customer' : 'Save changes'}
            </button>
            <Link
              to={isNew ? '/admin/customers' : `/admin/customers/${existing?.id}`}
              className="secondary-button"
            >
              Cancel
            </Link>
          </div>
        </form>

        {/* Right Summary Sidebar */}
        <aside className="edit-cust-side">
          <div className="card edit-side-card">
            <h3>Loan eligibility</h3>
            <span className="status status-current">
              Eligible for 1 more loan
            </span>

            <div className="edit-side-rows">
              <div>
                <span>Active loans</span>
                <b>
                  {existing ? `${existing.activeLoans} of ${existing.maxLoans}` : '0 of 2'}
                </b>
              </div>
              <div>
                <span>Current balance</span>
                <b>{existing?.currentBalance || 'LKR 0'}</b>
              </div>
              <div>
                <span>Latest loan</span>
                <b>{existing?.latestLoan || '—'}</b>
              </div>
            </div>

            {existing?.excludedNote && (
              <p className="edit-side-note">{existing.excludedNote}</p>
            )}
          </div>

          <div className="card edit-side-card">
            <h3>Record information</h3>
            <div className="edit-side-rows">
              <div>
                <span>Customer ID</span>
                <b>{existing?.id || 'Auto-assigned'}</b>
              </div>
              <div>
                <span>Registered</span>
                <b>{existing?.registeredDate || '21 Oct 2026'}</b>
              </div>
              <div>
                <span>Branch</span>
                <b>{existing?.branch || 'Colombo'}</b>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
};

export default EditCustomer;