import React, { useEffect, useRef, useState } from "react";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import InputBase from "@mui/material/InputBase";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import RefreshRounded from "@mui/icons-material/RefreshRounded";
import VerifiedUserRounded from "@mui/icons-material/VerifiedUserRounded";
import ShieldOutlined from "@mui/icons-material/ShieldOutlined";

import { sanitizeUrl } from "@braintree/sanitize-url";
import { useDispatch, useSelector } from "react-redux";

import { getDropURL } from "../../common/drop";
import { RootState } from "../../app/store";
import { setAdblockEnabled } from "../settings/settingsSlice";

type URLBarProps = {
  viewId: number;
  url: string;
  onURLChange: (url: string) => void;
  disabled?: boolean;
};

export function URLBar({ viewId, url, onURLChange, disabled }: URLBarProps) {
  const dispatch = useDispatch();
  const adblockEnabled = useSelector(
    (state: RootState) => state.settings.adblockEnabled,
  );
  const [blockedCount, setBlockedCount] = useState(0);

  useEffect(() => {
    window.kenku.getAdblockStats().then((stats) => {
      if (stats) {
        setBlockedCount(stats.count);
      }
    });

    window.kenku.on("ADBLOCK_STATS", ([stats]) => {
      if (stats && typeof stats.count === "number") {
        setBlockedCount(stats.count);
      }
    });

    return () => {
      window.kenku.removeAllListeners("ADBLOCK_STATS");
    };
  }, []);

  function handleToggleAdblock() {
    dispatch(setAdblockEnabled(!adblockEnabled));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const sanitizedUrl = sanitizeUrl(prependHttp(url));
    window.kenku.loadURL(viewId, sanitizedUrl);
  }

  function handleURLChange(e: React.ChangeEvent<HTMLInputElement>) {
    onURLChange(e.target.value);
  }

  function handleURLDrop(event: React.DragEvent<HTMLInputElement>) {
    event.preventDefault();
    const url = getDropURL(event.dataTransfer);
    if (url) {
      onURLChange(url);
    }
  }

  function handleBack() {
    window.kenku.goBack(viewId);
  }

  function handleForward() {
    window.kenku.goForward(viewId);
  }

  function handleReload() {
    window.kenku.reload(viewId);
  }

  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // Focus URL bar when changing tabs to an empty URL
    if (url === "") {
      inputRef.current?.focus();
    }
  }, [viewId, url]);

  const shieldTooltip = adblockEnabled
    ? `AdGuard ativo — ${blockedCount} anúncios/trackers bloqueados (clique para desativar)`
    : "Adblock desativado (clique para ativar)";

  return (
    <Stack
      direction="column"
      sx={{
        flexGrow: 1,
      }}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={{ py: 0.5, pb: 1, px: 2, alignItems: "center" }}
      >
        <IconButton onClick={handleBack} disabled={disabled} size="small">
          <ArrowBackRounded />
        </IconButton>
        <IconButton onClick={handleForward} disabled={disabled} size="small">
          <ArrowForwardRounded />
        </IconButton>
        <form onSubmit={handleSubmit} style={{ flexGrow: 1 }}>
          <InputBase
            inputRef={inputRef}
            sx={{
              bgcolor: "rgba(0, 0, 0, 0.15)",
              px: 2,
              borderRadius: "16px",
            }}
            placeholder={disabled ? "" : "Enter a URL"}
            inputProps={{ "aria-label": "enter a URL" }}
            value={url}
            fullWidth
            onChange={handleURLChange}
            disabled={disabled}
            onDrop={handleURLDrop}
          />
        </form>
        <Tooltip title={shieldTooltip}>
          <IconButton
            onClick={handleToggleAdblock}
            size="small"
            sx={{
              gap: 0.5,
              px: 1,
              borderRadius: "12px",
              color: adblockEnabled ? "#4caf50" : "text.disabled",
              bgcolor: adblockEnabled
                ? "rgba(76, 175, 80, 0.12)"
                : "transparent",
              "&:hover": {
                bgcolor: adblockEnabled
                  ? "rgba(76, 175, 80, 0.22)"
                  : "rgba(255, 255, 255, 0.08)",
              },
            }}
          >
            {adblockEnabled ? (
              <VerifiedUserRounded fontSize="small" />
            ) : (
              <ShieldOutlined fontSize="small" />
            )}
            {adblockEnabled && blockedCount > 0 && (
              <Typography
                variant="caption"
                sx={{ fontWeight: 700, lineHeight: 1 }}
              >
                {blockedCount > 999 ? "999+" : blockedCount}
              </Typography>
            )}
          </IconButton>
        </Tooltip>
        <IconButton onClick={handleReload} disabled={disabled} size="small">
          <RefreshRounded />
        </IconButton>
      </Stack>
    </Stack>
  );
}

function prependHttp(url: string, { https = true } = {}) {
  url = url.trim();

  if (/^\.*\/|^(?!localhost)\w+?:/.test(url)) {
    return url;
  }

  return url.replace(/^(?!(?:\w+?:)?\/\/)/, https ? "https://" : "http://");
}
