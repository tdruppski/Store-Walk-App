"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import Link from "next/link";

interface Walk {
  id: string;
  store_name: string;
  notes?: string;
  started_at: string;
  image_count: number;
}

export default function WalksPage() {
  const { data: session, status } = useSession();
  const [walks, setWalks] = useState<Walk[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status !== "authenticated") return;

    fetch("/api/walks")
      .then((res) => res.json())
      .then(setWalks)
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [status]);

  if (status === "loading" || loading) {
    return (
      <div className="px-4 pt-6 max-w-md mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="h-8 w-32 bg-gray-200 rounded animate-pulse" />
          <div className="h-9 w-16 bg-gray-200 rounded-lg animate-pulse" />
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="h-4 w-36 bg-gray-200 rounded animate-pulse" />
                  <div className="h-3 w-48 bg-gray-100 rounded animate-pulse" />
                </div>
                <div className="text-right space-y-1">
                  <div className="h-6 w-8 bg-gray-200 rounded animate-pulse ml-auto" />
                  <div className="h-2 w-10 bg-gray-100 rounded animate-pulse" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="px-4 pt-6 max-w-md mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">My Walks</h1>
        <Link
          href="/walks/new"
          className="bg-blue-600 text-white text-sm rounded-lg px-4 py-2 font-medium"
        >
          + New
        </Link>
      </div>

      {walks.length > 0 ? (
        <div className="space-y-3">
          {walks.map((walk) => (
            <Link
              key={walk.id}
              href={`/walks/${walk.id}`}
              className="block bg-white rounded-xl p-4 shadow-sm border border-gray-100 hover:border-blue-200 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">{walk.store_name}</h3>
                  <p className="text-xs text-gray-500">
                    {new Date(walk.started_at).toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </p>
                  {walk.notes && (
                    <p className="text-xs text-gray-400 mt-1 truncate max-w-[200px]">
                      {walk.notes}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-blue-600">
                    {walk.image_count}
                  </div>
                  <div className="text-[10px] text-gray-400">photos</div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 text-center">
          <p className="text-gray-400 text-sm">
            No walks yet. Start your first store walk!
          </p>
        </div>
      )}
    </div>
  );
}
