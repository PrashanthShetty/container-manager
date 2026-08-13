import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  InputAdornment,
  Skeleton,
  Snackbar,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import { api } from "../api/client";
import type { SearchResult, TopImage } from "../types";
import { tokens } from "../theme";
import { PullImageDialog } from "./Images";

function formatPulls(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return `${n}`;
}

export default function Discover() {
  const [tab, setTab] = useState<"top" | "search">("top");
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[] | null>(null);
  const [top, setTop] = useState<TopImage[] | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [pullTarget, setPullTarget] = useState<string | null>(null);

  useEffect(() => {
    api
      .topImages(12)
      .then(setTop)
      .catch((e) => setError(e.message));
  }, []);

  async function runSearch(q: string) {
    if (!q.trim()) return;
    setSearchResults(null);
    try {
      const results = await api.search(q.trim());
      setSearchResults(results);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed");
      setSearchResults([]);
    }
  }

  return (
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Browse popular images or search the registry, then install with one click.
      </Typography>

      {error && (
        <Alert severity="warning" sx={{ mb: 3 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        sx={{ mb: 3, borderBottom: `1px solid ${tokens.color.steel}` }}
      >
        <Tab value="top" icon={<TrendingUpIcon fontSize="small" />} iconPosition="start" label="Top containers" />
        <Tab value="search" icon={<SearchIcon fontSize="small" />} iconPosition="start" label="Search repo" />
      </Tabs>

      {tab === "search" && (
        <TextField
          fullWidth
          placeholder="Search Docker Hub, e.g. postgres, redis, node\u2026"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && runSearch(query)}
          sx={{ mb: 3 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
      )}

      {tab === "top" && (
        <Grid>
          {top === null
            ? Array.from({ length: 6 }).map((_, i) => (
                <Card key={i}>
                  <CardContent>
                    <Skeleton height={28} width="60%" />
                    <Skeleton height={20} />
                    <Skeleton height={20} width="40%" />
                  </CardContent>
                </Card>
              ))
            : top.map((img) => (
                <RepoCard
                  key={`${img.namespace}/${img.name}`}
                  namespace={img.namespace}
                  name={img.name}
                  description={img.description}
                  stat={`${formatPulls(img.pullCount)} pulls`}
                  stars={img.starCount}
                  official={img.namespace === "library"}
                  onInstall={() => setPullTarget(img.namespace === "library" ? img.name : `${img.namespace}/${img.name}`)}
                />
              ))}
        </Grid>
      )}

      {tab === "search" &&
        (searchResults === null ? (
          <Typography color="text.secondary" sx={{ py: 6, textAlign: "center" }}>
            Search Docker Hub to find an image to install.
          </Typography>
        ) : searchResults.length === 0 ? (
          <Typography color="text.secondary" sx={{ py: 6, textAlign: "center" }}>
            No repositories matched "{query}".
          </Typography>
        ) : (
          <Grid>
            {searchResults.map((r) => (
              <RepoCard
                key={`${r.namespace}/${r.name}`}
                namespace={r.namespace}
                name={r.name}
                description={r.description || "No description provided."}
                stat={r.pullCount ? `${r.pullCount} pulls` : undefined}
                stars={r.starCount}
                official={r.isOfficial}
                onInstall={() => setPullTarget(r.namespace === "library" ? r.name : `${r.namespace}/${r.name}`)}
              />
            ))}
          </Grid>
        ))}

      <PullImageDialog
        open={!!pullTarget}
        initialReference={pullTarget ?? undefined}
        onClose={() => setPullTarget(null)}
        onPulled={() => {
          setPullTarget(null);
          setToast("Image installed \u2014 find it under Images");
        }}
        onError={(msg) => setToast(msg)}
      />

      <Snackbar open={!!toast} autoHideDuration={4000} onClose={() => setToast("")} message={toast} />
    </Box>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
        gap: 2,
      }}
    >
      {children}
    </Box>
  );
}

function RepoCard({
  namespace,
  name,
  description,
  stat,
  stars,
  official,
  onInstall,
}: {
  namespace: string;
  name: string;
  description: string;
  stat?: string;
  stars: number;
  official: boolean;
  onInstall: () => void;
}) {
  return (
    <Card sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <CardContent sx={{ display: "flex", flexDirection: "column", flexGrow: 1 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1 }}>
          <Typography sx={{ fontFamily: '"JetBrains Mono", monospace', fontSize: "0.92rem" }}>
            {namespace === "library" ? name : `${namespace}/${name}`}
          </Typography>
          {official && (
            <VerifiedOutlinedIcon fontSize="small" sx={{ color: tokens.color.signal }} titleAccess="Official image" />
          )}
        </Stack>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            mb: 2,
            flexGrow: 1,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {description}
        </Typography>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
          {stat && <Chip size="small" label={stat} variant="outlined" />}
          <Chip
            size="small"
            icon={<StarBorderIcon sx={{ fontSize: "14px !important" }} />}
            label={stars}
            variant="outlined"
          />
        </Stack>
        <Button variant="outlined" size="small" onClick={onInstall}>
          Install
        </Button>
      </CardContent>
    </Card>
  );
}
