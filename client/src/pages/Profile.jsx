import { useEffect, useState } from 'react';
import { Calendar, LogOut, Mail, ShieldCheck, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Alert from '../components/common/Alert';
import Button from '../components/common/Button';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage } from '../services/api';
import { fetchCurrentUser } from '../services/authService';
import { getReadings } from '../services/readingService';
import { formatTimestamp } from '../utils/dateUtils';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(user);
  const [totalReadings, setTotalReadings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadProfile() {
      setLoading(true);
      setError('');
      try {
        const [meData, readingsData] = await Promise.all([
          fetchCurrentUser(),
          getReadings({ page: 1, limit: 1 }),
        ]);
        if (isMounted) {
          setProfile(meData.user);
          setTotalReadings(readingsData.pagination?.total ?? 0);
        }
      } catch (err) {
        if (isMounted) {
          setError(extractErrorMessage(err, 'Failed to load profile details.'));
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (loading) {
    return <LoadingSpinner label="Loading account details..." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Profile & Account
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your patient account information and active session.
        </p>
      </div>

      <Alert variant="error" message={error} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="text-base font-semibold text-slate-900">
            Patient Information
          </h2>

          <dl className="mt-5 divide-y divide-slate-100 text-sm">
            <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="flex items-center gap-2 text-slate-500">
                <User className="h-4 w-4" />
                Full Name
              </dt>
              <dd className="font-medium text-slate-900">
                {profile?.name || '—'}
              </dd>
            </div>

            <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="flex items-center gap-2 text-slate-500">
                <Mail className="h-4 w-4" />
                Email Address
              </dt>
              <dd className="font-medium text-slate-900">
                {profile?.email || '—'}
              </dd>
            </div>

            <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="flex items-center gap-2 text-slate-500">
                <Calendar className="h-4 w-4" />
                Member Since
              </dt>
              <dd className="font-medium text-slate-900">
                {formatTimestamp(profile?.created_at)}
              </dd>
            </div>

            <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <dt className="text-slate-500">Total Logged Readings</dt>
              <dd className="tabular-nums font-semibold text-teal-700">
                {totalReadings !== null ? totalReadings : '—'}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Account Security
                </h2>
                <p className="text-xs text-slate-500">JWT Session Active</p>
              </div>
            </div>
            <p className="mt-4 text-sm text-slate-600">
              All glucose logs and reports are scoped strictly to your
              authenticated patient account.
            </p>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <Button
              variant="secondary"
              onClick={handleLogout}
              className="w-full text-rose-700 hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" />
              Sign out of Sweety
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
