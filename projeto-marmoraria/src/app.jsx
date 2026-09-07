import AppRoutes from "./routes/appRoutes";
import { DataProvider } from "./data/DataContext";
import { SidebarProvider } from "./context/SidebarContext";

function App() {
  return (
    <DataProvider>
      <SidebarProvider>
        <AppRoutes />
      </SidebarProvider>
    </DataProvider>
  );
}

export default App;
