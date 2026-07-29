import React from 'react';
import Header from '../Header';
import Footer from '../Footer';

const PageLayout = ({ children, withFooter = true, mainClassName = '' }) => (
  <div className="flex min-h-screen flex-col bg-surface">
    <Header />
    <main className={`flex-grow ${mainClassName}`}>
      {children}
    </main>
    {withFooter ? <Footer /> : null}
  </div>
);

export default PageLayout;

