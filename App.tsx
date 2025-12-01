import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Chat from './components/modules/Chat';
import Visual from './components/modules/Visual';
import Live from './components/modules/Live';
import { AppModule } from './types';

const App: React.FC = () => {
  const [currentModule, setCurrentModule] = useState<AppModule>(AppModule.CHAT);

  const renderModule = () => {
    switch (currentModule) {
      case AppModule.CHAT:
        return <Chat />;
      case AppModule.VISUAL:
        return <Visual />;
      case AppModule.LIVE:
        return <Live />;
      default:
        return <Chat />;
    }
  };

  return (
    <div className="flex h-screen w-screen bg-slate-950 text-white font-sans overflow-hidden">
      <Sidebar currentModule={currentModule} setModule={setCurrentModule} />
      <main className="flex-1 h-full relative">
        {/* Background Gradients */}
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 -z-10" />
        {renderModule()}
      </main>
    </div>
  );
};

export default App;