"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import Link from "next/link";

interface Walk {
  id: string;
  store_name: string;
  started_at: string;
  image_count: number;
}

export default function HomePage() {
  const { data: session, status } = useSession();
  const [walks, setWalks] = useState<Walk[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status !== "authenticated") return;

    fetch("/api/walks")
      .then((res) => res.json())
      .then((data) => setWalks(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [status]);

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

  const totalImages = walks.reduce((sum, w) => sum + w.image_count, 0);
  const recentWalks = walks.slice(0, 3);

  return (
    <div className="px-4 pt-6 max-w-md mx-auto">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">
          Hey, {session.user?.name?.split(" ")[0]}
        </h1>
        <p className="text-gray-500 text-sm">Ready to capture some shelves?</p>
      </header>

      <div className="space-y-4">
        {/* Start New Walk */}
        <Link
          href="/walks/new"
          className="block bg-blue-600 text-white rounded-xl p-6 shadow-md hover:bg-blue-700 transition-colors"
        >
          <div className="text-lg font-semibold mb-1">+ New Store Walk</div>
          <p className="text-blue-100 text-sm">
            Start capturing shelf images at a store
          </p>
        </Link>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
            <div className="text-2xl font-bold text-blue-600">
              {loading ? "-" : walks.length}
            </div>
            <div className="text-xs text-gray-500">Total Walks</div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
            <div className="text-2xl font-bold text-blue-600">
              {loading ? "-" : totalImages}
            </div>
            <div className="text-xs text-gray-500">Images Captured</div>
          </div>
        </div>

        {/* Recent Walks */}
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <h2 className="font-semibold mb-3">Recent Walks</h2>
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div className="space-y-1.5">
                    <div className="h-4 w-28 bg-gray-200 rounded animate-pulse" />
                    <div className="h-2.5 w-36 bg-gray-100 rounded animate-pulse" />
                  </div>
                  <div className="h-3 w-14 bg-gray-100 rounded animate-pulse" />
                </div>
              ))}
            </div>
          ) : recentWalks.length > 0 ? (
            <div className="space-y-2">
              {recentWalks.map((walk) => (
                <Link
                  key={walk.id}
                  href={`/walks/${walk.id}`}
                  className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0"
                >
                  <div>
                    <p className="text-sm font-medium">{walk.store_name}</p>
                    <p className="text-[10px] text-gray-400">
                      {new Date(walk.started_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <span className="text-xs text-gray-400">
                    {walk.image_count} photos
                  </span>
                </Link>
              ))}
              {walks.length > 3 && (
                <Link
                  href="/walks"
                  className="block text-center text-xs text-blue-600 pt-2"
                >
                  View all {walks.length} walks
                </Link>
              )}
            </div>
          ) : (
            <p className="text-gray-400 text-sm">
              No walks yet. Start your first one above!
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
