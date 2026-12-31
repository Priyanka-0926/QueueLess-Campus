/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { QueueProvider, useQueue } from './context/QueueContext';
import { Header } from './components/layout/Header';
import { StudentDashboard } from './components/student/StudentDashboard';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { NotificationDrawer } from './components/common/NotificationDrawer';
import { ToastContainer } from './components/common/ToastContainer';
import { MobileBottomNav } from './components/layout/MobileBottomNav';

const AppContent: React.FC = () => {
  const { currentRole, setRole, toasts, dismissToast } = useQueue();
  const [currentTab, setCurrentTab] = useState<string>('services');
  const [isNotificationsOpen, setIsNotificationsOpen] = useState<boolean>(false);

  const handleSelectTab = (tab: string) => {
    setCurrentTab(tab);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-900 font-sans selection:bg-indigo-100 selection:text-indigo-900 overflow-x-hidden">
      <Header
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-20 md:pb-8">
        {currentRole === 'student' ? (
          <StudentDashboard
            currentTab={currentTab}
            onSelectTab={handleSelectTab}
          />
        ) : (
          <AdminDashboard
            currentTab={currentTab}
            onSelectTab={handleSelectTab}
          />
        )}
      </main>

      <footer className="hidden md:block border-t border-slate-200 bg-white py-5 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-slate-600">© 2026 QueueLess Campus. All rights reserved.</p>
          <div className="flex items-center gap-4 text-slate-500">
            <button
              onClick={() => {
                setRole('student');
                setCurrentTab('services');
              }}
              className="hover:text-slate-900 transition-colors"
            >
              Services
            </button>
            <button
              onClick={() => {
                setRole('student');
                setCurrentTab('map');
              }}
              className="hover:text-slate-900 transition-colors"
            >
              Campus Map
            </button>
            <button
              onClick={() => {
                setRole('admin');
                setCurrentTab('overview');
              }}
              className="hover:text-slate-900 transition-colors"
            >
              Staff Portal
            </button>
          </div>
        </div>
      </footer>

      <MobileBottomNav currentTab={currentTab} onSelectTab={handleSelectTab} />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <NotificationDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        onViewTicket={() => {
          setRole('student');
          setCurrentTab('tickets');
        }}
      />
    </div>
  );
};

export default function App() {
  return (
    <QueueProvider>
      <AppContent />
    </QueueProvider>
  );
}
