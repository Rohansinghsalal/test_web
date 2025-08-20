import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [inventoryUpdates, setInventoryUpdates] = useState([]);

  useEffect(() => {
    // Initialize socket connection with enhanced production configuration
    const getSocketUrl = () => {
      // Check if we have a specific socket URL configured
      if (import.meta.env.VITE_SOCKET_URL && import.meta.env.VITE_SOCKET_URL.trim() !== '') {
        console.log('🔧 Using configured Socket.IO URL:', import.meta.env.VITE_SOCKET_URL);
        return import.meta.env.VITE_SOCKET_URL;
      }

      // In production build mode, check if we're running locally (preview)
      if (import.meta.env.PROD) {
        const hostname = window.location.hostname;
        console.log('🌐 Production mode detected, hostname:', hostname);

        // If running locally (preview mode), connect to backend server
        if (hostname === 'localhost' || hostname === '127.0.0.1') {
          console.log('🏠 Local preview mode, using localhost backend');
          return 'http://localhost:5001';
        }

        // For actual production deployment, use current origin
        const socketUrl = window.location.origin;
        console.log('🚀 Production deployment, using origin:', socketUrl);
        return socketUrl;
      }

      // In development, use the API URL or fallback to localhost:5001
      const devUrl = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:5001';
      console.log('🛠️ Development mode, using URL:', devUrl);
      return devUrl;
    };

    const socketUrl = getSocketUrl();
    console.log('🔌 Initializing Socket.IO connection to:', socketUrl);

    // Enhanced configuration for production compatibility
    const socketOptions = {
      // Transport configuration - try polling first for better compatibility
      transports: ['polling', 'websocket'],

      // Timeout and reconnection settings
      timeout: 30000, // Increased timeout for production
      reconnection: true,
      reconnectionAttempts: 10, // More attempts for production
      reconnectionDelay: 2000, // Longer delay between attempts
      reconnectionDelayMax: 10000, // Max delay
      maxReconnectionAttempts: 10,

      // Connection settings
      forceNew: false,
      withCredentials: true,

      // Additional production settings
      upgrade: true, // Allow transport upgrades
      rememberUpgrade: true, // Remember successful upgrades

      // Query parameters for debugging
      query: {
        timestamp: Date.now(),
        client: 'admin-panel'
      }
    };

    // Log configuration for debugging
    console.log('🔧 Socket.IO options:', socketOptions);

    const socketInstance = io(socketUrl, socketOptions);

    socketInstance.on('connect', () => {
      console.log('✅ Socket.IO: Connected successfully - ID:', socketInstance.id);
      console.log('🔄 Socket.IO: Transport:', socketInstance.io.engine.transport.name);
      setConnected(true);
      setSocket(socketInstance);

      // Join inventory and POS rooms using proper client-side emit
      socketInstance.emit('join', 'inventory');
      socketInstance.emit('join', 'pos');

      toast.success('Real-time connection established');
    });

    socketInstance.on('disconnect', (reason) => {
      console.log('❌ Socket.IO: Disconnected - Reason:', reason);
      setConnected(false);

      if (reason === 'io server disconnect') {
        // Server initiated disconnect, reconnect manually
        socketInstance.connect();
      }

      toast.error('Real-time connection lost');
    });

    socketInstance.on('connect_error', (error) => {
      console.error('🚨 Socket.IO: Connection error:', error);
      setConnected(false);
      toast.error(`Connection failed: ${error.message || 'Unknown error'}`);
    });

    socketInstance.on('reconnect', (attemptNumber) => {
      console.log('🔄 Socket.IO: Reconnected after', attemptNumber, 'attempts');
      toast.success('Real-time connection restored');
    });

    socketInstance.on('reconnect_attempt', (attemptNumber) => {
      console.log('🔄 Socket.IO: Reconnection attempt', attemptNumber);
    });

    socketInstance.on('reconnect_error', (error) => {
      console.error('🚨 Socket.IO: Reconnection error:', error);
    });

    socketInstance.on('reconnect_failed', () => {
      console.error('❌ Socket.IO: Reconnection failed');
      toast.error('Failed to restore real-time connection');
    });

    // Handle room join confirmations
    socketInstance.on('joined-room', (data) => {
      console.log('🏠 Socket.IO: Successfully joined room:', data.room);
    });

    socketInstance.on('left-room', (data) => {
      console.log('🚪 Socket.IO: Successfully left room:', data.room);
    });

    // Handle server errors
    socketInstance.on('error', (error) => {
      console.error('🚨 Socket.IO: Server error:', error);
      toast.error(`Server error: ${error.message || 'Unknown error'}`);
    });

    // Listen for inventory updates
    socketInstance.on('inventory-updated', (data) => {
      console.log('Inventory update received:', data);
      
      setInventoryUpdates(prev => [data, ...prev.slice(0, 49)]); // Keep last 50 updates
      
      // Show toast notification based on update type
      switch (data.type) {
        case 'stock-addition':
          toast.success(`Stock added: ${data.product_name} (+${data.quantity_added})`);
          break;
        case 'stock-removal':
          toast.warning(`Stock removed: ${data.product_name} (-${data.quantity_removed})`);
          break;
        case 'stock-reduction':
          toast(`Stock sold: ${data.product_name} (-${data.quantity_sold})`, {
            icon: 'ℹ️',
            style: { background: '#3b82f6', color: 'white' }
          });
          break;
        case 'stock-update':
          toast(`Stock updated: ${data.product_name} (${data.new_quantity})`, {
            icon: 'ℹ️',
            style: { background: '#3b82f6', color: 'white' }
          });
          break;
        default:
          toast(`Inventory updated: ${data.product_name}`, {
            icon: 'ℹ️',
            style: { background: '#3b82f6', color: 'white' }
          });
      }
    });

    // Listen for transaction updates
    socketInstance.on('transaction-completed', (data) => {
      console.log('Transaction completed:', data);
      toast.success(`Transaction completed: ${data.transaction.transaction_number}`);

      // Trigger inventory refresh
      if (window.location.pathname.includes('/inventory')) {
        window.location.reload();
      }
    });

    // Listen for invoice updates
    socketInstance.on('invoice-generated', (data) => {
      console.log('Invoice generated:', data);
      toast.success(`Invoice ${data.invoice_number} generated successfully!`);

      // Trigger invoice list refresh if on invoices page
      if (window.location.pathname.includes('/invoices')) {
        window.dispatchEvent(new CustomEvent('invoice-updated', { detail: data }));
      }
    });

    socketInstance.on('invoice-status-updated', (data) => {
      console.log('Invoice status updated:', data);
      toast(`Invoice ${data.invoice_number} status: ${data.status}`, {
        icon: '📄',
        style: { background: '#10b981', color: 'white' }
      });

      // Trigger invoice list refresh if on invoices page
      if (window.location.pathname.includes('/invoices')) {
        window.dispatchEvent(new CustomEvent('invoice-updated', { detail: data }));
      }
    });

    socketInstance.on('invoice-sent', (data) => {
      console.log('Invoice sent:', data);
      toast.success(`Invoice ${data.invoice_number} sent to ${data.recipient_email}`);

      // Trigger invoice list refresh if on invoices page
      if (window.location.pathname.includes('/invoices')) {
        window.dispatchEvent(new CustomEvent('invoice-updated', { detail: data }));
      }
    });

    socketInstance.on('invoice-payment-received', (data) => {
      console.log('Invoice payment received:', data);
      toast.success(`Payment received for invoice ${data.invoice_number}!`);

      // Trigger invoice list refresh if on invoices page
      if (window.location.pathname.includes('/invoices')) {
        window.dispatchEvent(new CustomEvent('invoice-updated', { detail: data }));
      }
    });

    // Cleanup on unmount
    return () => {
      socketInstance.emit('leave', 'inventory');
      socketInstance.emit('leave', 'pos');
      socketInstance.emit('leave', 'invoices');
      socketInstance.off('invoice-generated');
      socketInstance.off('invoice-status-updated');
      socketInstance.off('invoice-sent');
      socketInstance.off('invoice-payment-received');
      socketInstance.disconnect();
    };
  }, []);

  const emitInventoryUpdate = (data) => {
    if (socket && connected) {
      socket.emit('inventory-update', data);
    }
  };

  const emitPOSEvent = (event, data) => {
    if (socket && connected) {
      socket.emit(event, data);
    }
  };

  const joinRoom = (room) => {
    if (socket && connected) {
      socket.emit('join', room);
    }
  };

  const leaveRoom = (room) => {
    if (socket && connected) {
      socket.emit('leave', room);
    }
  };

  const clearInventoryUpdates = () => {
    setInventoryUpdates([]);
  };

  const value = {
    socket,
    connected,
    inventoryUpdates,
    emitInventoryUpdate,
    emitPOSEvent,
    joinRoom,
    leaveRoom,
    clearInventoryUpdates
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};
