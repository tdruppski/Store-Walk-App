"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import Link from "next/link";

// Preview page — shows all UI screens with mock data.
// Requires authentication to prevent unauthorized access.

const mockWalks = [
  {
    id: "1",
    store_name: "Walmart #4521",
    started_at: new Date(Date.now() - 86400000).toISOString(),
    image_count: 8,
    notes: "Weekly shelf audit - aisle 3-7",
  },
  {
    id: "2",
    store_name: "Target Downtown",
    started_at: new Date(Date.now() - 259200000).toISOString(),
    image_count: 5,
    notes: "",
  },
  {
    id: "3",
    store_name: "Kroger Main St",
    started_at: new Date(Date.now() - 604800000).toISOString(),
    image_count: 12,
    notes: "End cap displays",
  },
];

function PreviewNav({ screen, setScreen }: { screen: string; setScreen: (s: string) => void }) {
  const tabs = [
    { id: "home", label: "Home", icon: "🏠" },
    { id: "walks", label: "Walks", icon: "📋" },
    { id: "new-walk", label: "New Walk", icon: "📸" },
    { id: "capture", label: "Capturing", icon: "📷" },
    { id: "detail", label: "Walk Detail", icon: "🔍" },
  ];

  return (
    <div className="fixed top-0 left-0 right-0 bg-blue-600 text-white px-4 py-2 z-50">
      <div className="flex items-center justify-between max-w-md mx-auto">
        <span className="text-xs font-bold">PREVIEW MODE</span>
        <div className="flex gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setScreen(tab.id)}
              className={`text-[10px] px-2 py-1 rounded ${
                screen === tab.id ? "bg-white text-blue-600 font-bold" : "bg-blue-500"
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2 z-50">
      <div className="flex items-center justify-around max-w-md mx-auto">
        <div className="flex flex-col items-center gap-1 px-3 py-1 text-blue-600 font-semibold text-xs">
          <span className="text-lg">🏠</span>Home
        </div>
        <div className="flex flex-col items-center gap-1 px-3 py-1 text-gray-500 text-xs">
          <span className="text-lg">📋</span>Walks
        </div>
        <div className="flex flex-col items-center gap-1 px-3 py-1 text-gray-500 text-xs">
          <span className="text-lg">👤</span>Sign Out
        </div>
      </div>
    </nav>
  );
}

function HomeScreen() {
  const totalImages = mockWalks.reduce((sum, w) => sum + w.image_count, 0);
  return (
    <div className="px-4 pt-6 max-w-md mx-auto">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">Hey, Todd</h1>
        <p className="text-gray-500 text-sm">Ready to capture some shelves?</p>
      </header>
      <div className="space-y-4">
        <div className="block bg-blue-600 text-white rounded-xl p-6 shadow-md">
          <div className="text-lg font-semibold mb-1">+ New Store Walk</div>
          <p className="text-blue-100 text-sm">Start capturing shelf images at a store</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
            <div className="text-2xl font-bold text-blue-600">{mockWalks.length}</div>
            <div className="text-xs text-gray-500">Total Walks</div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
            <div className="text-2xl font-bold text-blue-600">{totalImages}</div>
            <div className="text-xs text-gray-500">Images Captured</div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <h2 className="font-semibold mb-3">Recent Walks</h2>
          <div className="space-y-2">
            {mockWalks.map((walk) => (
              <div key={walk.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <p className="text-sm font-medium">{walk.store_name}</p>
                  <p className="text-[10px] text-gray-400">
                    {new Date(walk.started_at).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                  </p>
                </div>
                <span className="text-xs text-gray-400">{walk.image_count} photos</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function WalksScreen() {
  return (
    <div className="px-4 pt-6 max-w-md mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">My Walks</h1>
        <span className="bg-blue-600 text-white text-sm rounded-lg px-4 py-2 font-medium">+ New</span>
      </div>
      <div className="space-y-3">
        {mockWalks.map((walk) => (
          <div key={walk.id} className="block bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">{walk.store_name}</h3>
                <p className="text-xs text-gray-500">
                  {new Date(walk.started_at).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                </p>
                {walk.notes && <p className="text-xs text-gray-400 mt-1 truncate max-w-[200px]">{walk.notes}</p>}
              </div>
              <div className="text-right">
                <div className="text-lg font-bold text-blue-600">{walk.image_count}</div>
                <div className="text-[10px] text-gray-400">photos</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function NewWalkScreen() {
  return (
    <div className="px-4 pt-6 max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-6">New Store Walk</h1>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Store Name</label>
          <input type="text" value="Walmart #4521" readOnly className="w-full border border-gray-300 rounded-lg px-4 py-3 text-base bg-white" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
          <textarea value="Weekly shelf audit" readOnly rows={2} className="w-full border border-gray-300 rounded-lg px-4 py-3 text-base resize-none bg-white" />
        </div>
        <p className="text-xs text-green-600">GPS locked: 33.4484, -112.0740</p>
        <button className="w-full bg-blue-600 text-white rounded-xl py-4 text-lg font-semibold">Start Capturing</button>
      </div>
    </div>
  );
}

function CaptureScreen() {
  const placeholderImages = [
    { id: "1", color: "bg-gray-300" },
    { id: "2", color: "bg-gray-200" },
    { id: "3", color: "bg-gray-300" },
    { id: "4", color: "bg-gray-200" },
  ];

  return (
    <div className="px-4 pt-6 max-w-md mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-lg font-bold">Walmart #4521</h1>
          <p className="text-xs text-gray-500">4 photos captured</p>
        </div>
        <button className="bg-green-600 text-white rounded-lg px-4 py-2 text-sm font-semibold">Finish Walk</button>
      </div>
      <button className="w-full bg-blue-600 text-white rounded-xl py-4 px-6 text-lg font-semibold shadow-lg flex items-center justify-center gap-3">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        Capture Shelf Photo
      </button>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {placeholderImages.map((img) => (
          <div key={img.id} className="relative bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm">
            <div className={`w-full h-32 ${img.color} flex items-center justify-center text-gray-400 text-xs`}>
              Shelf photo {img.id}
            </div>
            <div className="p-2">
              <p className="text-[10px] text-gray-400">33.4484, -112.0740</p>
              <p className="text-[10px] text-blue-600 mt-1">+ Add note</p>
            </div>
            <button className="absolute top-1 right-1 bg-black/50 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs">x</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function DetailScreen() {
  return (
    <div className="px-4 pt-6 max-w-md mx-auto">
      <span className="text-blue-600 text-sm mb-4 block">&larr; Back to walks</span>
      <div className="mb-4">
        <h1 className="text-2xl font-bold">Walmart #4521</h1>
        <p className="text-gray-500 text-sm">Mon, Feb 10, 2026, 2:30 PM</p>
        <p className="text-gray-600 text-sm mt-1">Weekly shelf audit - aisle 3-7</p>
      </div>

      {/* AI Processing card */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 shadow-sm">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h3 className="text-sm font-semibold">AI Analysis</h3>
            <p className="text-[10px] text-gray-400">6/8 images processed</p>
          </div>
          <button className="bg-purple-600 text-white text-xs rounded-lg px-3 py-1.5 font-medium">Analyze All (2)</button>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-1.5">
          <div className="bg-purple-600 h-1.5 rounded-full" style={{ width: "75%" }} />
        </div>
      </div>

      {/* Export card */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 shadow-sm">
        <h3 className="text-sm font-semibold mb-3">Export Data</h3>
        <div className="flex gap-2">
          <button className="flex-1 bg-green-600 text-white text-xs rounded-lg px-3 py-2.5 font-medium flex items-center justify-center gap-2">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10H7v-2h10v2z" /></svg>
            Google Sheets
          </button>
          <button className="flex-1 bg-gray-600 text-white text-xs rounded-lg px-3 py-2.5 font-medium flex items-center justify-center gap-2">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z" /></svg>
            Download CSV
          </button>
        </div>
      </div>

      {/* Sample image with AI results */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm mb-4">
        <div className="w-full h-48 bg-gray-200 flex items-center justify-center text-gray-400 text-sm">
          Shelf photo
        </div>
        <div className="p-3">
          <p className="text-sm text-gray-700 mb-1">Aisle 3 - cereal section</p>
          <p className="text-[10px] text-gray-400">GPS: 33.4484, -112.0740</p>
          <div className="bg-gray-50 rounded-lg p-3 mt-2 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-purple-700">5 products found</span>
              <span className="text-[10px] text-gray-400">Grocery - Breakfast</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {["$3.99", "$4.49", "$5.29", "$2.99", "$6.49"].map((price, i) => (
                <span key={i} className="bg-green-100 text-green-800 text-[10px] px-2 py-0.5 rounded-full font-medium">{price}</span>
              ))}
            </div>
            <div className="space-y-2">
              {[
                { name: "Cheerios Original 18oz", brand: "General Mills", price: "$3.99", size: "18 oz" },
                { name: "Frosted Flakes Family Size", brand: "Kellogg's", price: "$5.29", size: "24 oz" },
                { name: "Honey Nut Cheerios", brand: "General Mills", price: "$4.49", size: "15.4 oz" },
              ].map((p, i) => (
                <div key={i} className="bg-white rounded-lg border border-gray-100 p-2.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-medium text-gray-900">{p.name}</p>
                      <p className="text-[10px] text-gray-500">{p.brand}</p>
                    </div>
                    <span className="text-xs font-semibold text-green-700">{p.price}</span>
                  </div>
                  <div className="flex gap-3 mt-1">
                    <span className="text-[10px] text-gray-400">{p.size}</span>
                    <span className="text-[10px] text-gray-400">Cereal</span>
                    <span className="text-[10px] text-gray-400">top shelf</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Another image - unprocessed */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <div className="w-full h-48 bg-gray-100 flex items-center justify-center text-gray-400 text-sm">
          Shelf photo 2
        </div>
        <div className="p-3">
          <p className="text-sm text-gray-700 mb-1">Aisle 5 - beverages</p>
          <p className="text-[10px] text-gray-400">GPS: 33.4485, -112.0741</p>
          <div className="mt-2">
            <button className="text-xs bg-purple-100 text-purple-700 px-3 py-1 rounded-full font-medium">
              Analyze this image
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PreviewPage() {
  const { data: session, status } = useSession();
  const [screen, setScreen] = useState("home");

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="bg-gray-50 text-gray-900 min-h-screen pt-10 pb-20">
      <PreviewNav screen={screen} setScreen={setScreen} />

      {screen === "home" && <HomeScreen />}
      {screen === "walks" && <WalksScreen />}
      {screen === "new-walk" && <NewWalkScreen />}
      {screen === "capture" && <CaptureScreen />}
      {screen === "detail" && <DetailScreen />}

      <BottomNav />
    </div>
  );
}
