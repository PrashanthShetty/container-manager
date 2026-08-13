import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Overview from "./pages/Overview";
import Containers from "./pages/Containers";
import Images from "./pages/Images";
import Discover from "./pages/Discover";
import { RuntimeProvider } from "./context/RuntimeContext";

export default function App() {
  return (
    <RuntimeProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/containers" element={<Containers />} />
          <Route path="/images" element={<Images />} />
          <Route path="/discover" element={<Discover />} />
        </Routes>
      </Layout>
    </RuntimeProvider>
  );
}
