import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/lib/auth";
import ProtectedRoute from "@/components/ProtectedRoute";
import Layout from "@/components/Layout";

// Pages
import LoginPage from "@/pages/LoginPage";
import Dashboard from "@/pages/Dashboard";
import PostsPage from "@/pages/PostsPage";
import PostEditor from "@/pages/PostEditor";
import CategoriesPage from "@/pages/CategoriesPage";
import PagesPage from "@/pages/PagesPage";
import MediaPage from "@/pages/MediaPage";
import UsersPage from "@/pages/UsersPage";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      
      <ProtectedRoute path="/" exact>
        <Layout>
          <Dashboard />
        </Layout>
      </ProtectedRoute>
      
      <ProtectedRoute path="/posts" exact>
        <Layout>
          <PostsPage />
        </Layout>
      </ProtectedRoute>
      
      <ProtectedRoute path="/posts/new">
        <Layout>
          <PostEditor />
        </Layout>
      </ProtectedRoute>
      
      <ProtectedRoute path="/posts/:id/edit">
        <Layout>
          <PostEditor />
        </Layout>
      </ProtectedRoute>
      
      <ProtectedRoute path="/categories">
        <Layout>
          <CategoriesPage />
        </Layout>
      </ProtectedRoute>
      
      <ProtectedRoute path="/pages">
        <Layout>
          <PagesPage />
        </Layout>
      </ProtectedRoute>
      
      <ProtectedRoute path="/media">
        <Layout>
          <MediaPage />
        </Layout>
      </ProtectedRoute>
      
      <ProtectedRoute path="/users" requiredRole="admin">
        <Layout>
          <UsersPage />
        </Layout>
      </ProtectedRoute>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;