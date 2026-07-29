import Header from '../../components/Header';
import Footer from '../../components/Footer';
import ManagerSidebar from './components/ManagerSidebar';
import ManagerToolbar from './components/ManagerToolbar';

const DashboardLayout = ({
  activeTab,
  userRole,
  isSidebarOpen,
  onTabSwitch,
  onCloseSidebar,
  toolbarProps,
  children
}) => (
  <div className="min-h-screen bg-background overflow-hidden">
    <Header />

    <div className="flex min-h-screen overflow-hidden pt-[100px]">
      <ManagerSidebar
        activeTab={activeTab}
        userRole={userRole}
        isOpen={isSidebarOpen}
        onTabSwitch={onTabSwitch}
        onClose={onCloseSidebar}
      />

      <div className="flex-grow flex flex-col overflow-hidden bg-surface/30 text-left">
        <ManagerToolbar
          activeTab={activeTab}
          userRole={userRole}
          {...toolbarProps}
        />
        <div className="flex-grow p-8 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>

    <Footer />
  </div>
);

export default DashboardLayout;
