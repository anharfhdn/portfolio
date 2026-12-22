"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Home, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getAllBlogPostsLengthAdmin } from "@/lib/blog";
import { getProjectsCountAdmin } from "@/lib/projects";
import { getSkillsCountAdmin } from "@/lib/skills";
import { getExperienceCountAdmin } from "@/lib/experience";
import {
  fetchDashboardStats,
  type DashboardStats,
} from "@/lib/adminAnalytics";

export default function AdminClient() {
  const [postsLength, setPostsLength] = useState(0);
  const [projectsLength, setProjectsLength] = useState(0);
  const [skillsLength, setSkillsLength] = useState(0);
  const [experienceLength, setExperienceLength] = useState(0);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const handle = requestAnimationFrame(() => {
      setMounted(true);
    });
    return () => cancelAnimationFrame(handle);
  }, []);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const length = await getAllBlogPostsLengthAdmin();
        setPostsLength(length);
      } catch (e) {
        console.error("Failed to load admin stats", e);
      }
      try {
        const count = await getProjectsCountAdmin();
        setProjectsLength(count);
      } catch (e) {
        console.error("Failed to load project stats", e);
      }
      try {
        const count = await getSkillsCountAdmin();
        setSkillsLength(count);
      } catch (e) {
        console.error("Failed to load skill stats", e);
      }
      try {
        const count = await getExperienceCountAdmin();
        setExperienceLength(count);
      } catch (e) {
        console.error("Failed to load experience stats", e);
      }
      try {
        setStats(await fetchDashboardStats());
      } catch (e) {
        console.error("Failed to load dashboard stats", e);
      }
    };
    fetchStats();
  }, []);

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.href = "/";
  };

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="flex-grow grid-bg pt-32 pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-12">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-4xl font-bold tracking-tight">Admin Panel</h1>
              <div className="flex gap-2">
                <Link href="/">
                  <Button variant="outline" size="sm">
                    <Home size={18} className="mr-2" />
                    Home
                  </Button>
                </Link>
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  <LogOut size={18} className="mr-2" />
                  Log out
                </Button>
              </div>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Link href="/admin/blog">
              <Card className="p-6 hover:border-emerald-500/50 transition-colors cursor-pointer h-full">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold mb-2">Blog Posts</h3>
                    <p className="text-sm text-muted-foreground">
                      Manage and create blog posts
                    </p>
                  </div>
                  <h3 className="text-4xl font-bold text-emerald-600">
                    {postsLength}
                  </h3>
                </div>
                <Button variant="outline" className="w-full">
                  Manage Posts
                </Button>
              </Card>
            </Link>

            <Link href="/admin/projects">
              <Card className="p-6 hover:border-emerald-500/50 transition-colors cursor-pointer h-full">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold mb-2">Projects</h3>
                    <p className="text-sm text-muted-foreground">
                      Manage portfolio projects
                    </p>
                  </div>
                  <h3 className="text-4xl font-bold text-emerald-600">
                    {projectsLength}
                  </h3>
                </div>
                <Button variant="outline" className="w-full">
                  Manage Projects
                </Button>
              </Card>
            </Link>

            <Link href="/admin/analytics">
              <Card className="p-6 hover:border-emerald-500/50 transition-colors cursor-pointer h-full">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold mb-2">Analytics</h3>
                    <p className="text-sm text-muted-foreground">
                      Views, visitors and clicks
                    </p>
                  </div>
                  <h3 className="text-4xl font-bold text-emerald-600">
                    {stats?.viewsToday ?? "–"}
                  </h3>
                </div>
                <Button variant="outline" className="w-full">
                  View Analytics
                </Button>
              </Card>
            </Link>

            <Link href="/admin/skills">
              <Card className="p-6 hover:border-emerald-500/50 transition-colors cursor-pointer h-full">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold mb-2">Skills</h3>
                    <p className="text-sm text-muted-foreground">
                      Manage skills and stack lists
                    </p>
                  </div>
                  <h3 className="text-4xl font-bold text-emerald-600">
                    {skillsLength}
                  </h3>
                </div>
                <Button variant="outline" className="w-full">
                  Manage Skills
                </Button>
              </Card>
            </Link>

            <Link href="/admin/experience">
              <Card className="p-6 hover:border-emerald-500/50 transition-colors cursor-pointer h-full">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold mb-2">Experience</h3>
                    <p className="text-sm text-muted-foreground">
                      Manage work experience
                    </p>
                  </div>
                  <h3 className="text-4xl font-bold text-emerald-600">
                    {experienceLength}
                  </h3>
                </div>
                <Button variant="outline" className="w-full">
                  Manage Experience
                </Button>
              </Card>
            </Link>

            <Link href="/admin/settings">
              <Card className="p-6 hover:border-emerald-500/50 transition-colors cursor-pointer h-full">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold mb-2">Settings</h3>
                    <p className="text-sm text-muted-foreground">
                      Profile, contacts, socials, categories
                    </p>
                  </div>
                </div>
                <Button variant="outline" className="w-full">
                  Manage Settings
                </Button>
              </Card>
            </Link>

            <Link href="/admin/status">
              <Card className="p-6 hover:border-emerald-500/50 transition-colors cursor-pointer h-full">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold mb-2">System Status</h3>
                    <p className="text-sm text-muted-foreground">
                      Monitor system health and status
                    </p>
                  </div>
                  <h3
                    className={`text-4xl font-bold ${
                      !stats
                        ? "text-gray-300"
                        : stats.health === "ok"
                          ? "text-emerald-600"
                          : stats.health === "warn"
                            ? "text-amber-500"
                            : "text-red-500"
                    }`}
                  >
                    {!stats
                      ? "–"
                      : stats.health === "ok"
                        ? "OK"
                        : stats.health === "warn"
                          ? "WARN"
                          : "DOWN"}
                  </h3>
                </div>
                <Button variant="outline" className="w-full">
                  View Status
                </Button>
              </Card>
            </Link>

            <Link href="/admin/logs">
              <Card className="p-6 hover:border-emerald-500/50 transition-colors cursor-pointer h-full">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold mb-2">Logs</h3>
                    <p className="text-sm text-muted-foreground">
                      View system and error logs
                    </p>
                  </div>
                  <h3
                    className={`text-4xl font-bold ${
                      !stats
                        ? "text-gray-300"
                        : stats.errorsToday > 0
                          ? "text-red-500"
                          : "text-emerald-600"
                    }`}
                  >
                    {stats ? stats.errorsToday : "–"}
                  </h3>
                </div>
                <Button variant="outline" className="w-full">
                  View Logs
                </Button>
              </Card>
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
