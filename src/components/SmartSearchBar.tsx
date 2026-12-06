import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { ItemIconBadge } from './ItemIconBadge';
import type {
  FurnitureDoc,
  InventoryItemDoc,
  PhotoAssetDoc,
  RoomDoc,
  SearchMatch,
} from '../types/inventory';

interface SmartSearchBarProps {
  rooms: RoomDoc[];
  furniture: FurnitureDoc[];
  items: InventoryItemDoc[];
  photosById: Record<string, PhotoAssetDoc>;
  onSelectMatch: (match: SearchMatch) => void;
  autoFocus?: boolean;
}

export const SmartSearchBar: React.FC<SmartSearchBarProps> = ({
  rooms,
  furniture,
  items,
  photosById,
  onSelectMatch,
  autoFocus = false,
}) => {
  const [queryText, setQueryText] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
      setFocused(true);
    }
  }, [autoFocus]);

  const matches = useMemo<SearchMatch[]>(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return [];

    const tokens = q.split(/\s+/).filter(Boolean);
    const roomMap = new Map(rooms.map((r) => [r.id, r]));
    const furnMap = new Map(furniture.map((f) => [f.id, f]));

    const scored: SearchMatch[] = [];

    for (const item of items) {
      const room = roomMap.get(item.roomId);
      const furn = furnMap.get(item.furnitureId);
      if (!room || !furn) continue;
      const compartment = furn.compartments.find((c) => c.id === item.compartmentId) || {
        id: item.compartmentId,
        label: 'Compartment',
      };

      const nameLower = item.name.toLowerCase();
      const descLower = (item.description || '').toLowerCase();
      const keysLower = (item.keywords || '').toLowerCase();
      const pathText = `${room.name} ${furn.name} ${compartment.label}`.toLowerCase();
      const combined = `${nameLower} ${keysLower} ${descLower} ${pathText}`;

      // All tokens must match somewhere (partial substring support)
      const allTokensHit = tokens.every((tok) => combined.includes(tok));
      if (!allTokensHit) continue;

      let score = 0;
      if (nameLower === q) score += 100;
      else if (nameLower.startsWith(q)) score += 60;
      else if (nameLower.includes(q)) score += 40;
      if (keysLower.includes(q)) score += 25;
      if (descLower.includes(q)) score += 15;
      if (pathText.includes(q)) score += 10;

      scored.push({
        item,
        room,
        furniture: furn,
        compartment,
        score,
        fullPath: `${item.name} → ${room.name} → ${furn.name} → ${compartment.label}`,
      });
    }

    return scored.sort((a, b) => b.score - a.score).slice(0, 8);
  }, [queryText, rooms, furniture, items]);

  const handlePick = (match: SearchMatch) => {
    onSelectMatch(match);
    setFocused(false);
  };

  const showDropdown = focused && queryText.trim().length > 0;

  return (
    <div className="relative w-full">
      <div className="relative flex items-center">
        <Search
          className="w-4.5 h-4.5 absolute left-4 text-[#7A6F62] dark:text-[#96A0B8] pointer-events-none"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          value={queryText}
          onChange={(e) => {
            setQueryText(e.target.value);
            setFocused(true);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            // Delay slightly so click on result fires cleanly
            setTimeout(() => setFocused(false), 180);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && matches.length > 0) {
              e.preventDefault();
              handlePick(matches[0]);
            } else if (e.key === 'Escape') {
              setFocused(false);
              inputRef.current?.blur();
            }
          }}
          placeholder="Search items, drawers, or keywords (e.g. pen drive, usb, cleaning)..."
          aria-label="Search home inventory"
          className="w-full h-12 pl-11 pr-11 rounded-2xl bg-white dark:bg-[#1C2233] border border-[#DDD3C3] dark:border-[#2E3854] text-sm text-[#231F1C] dark:text-[#F4EFE6] placeholder:text-[#8E8273] dark:placeholder:text-[#7F8AA4] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#2E6B5E] dark:focus:ring-amber-400 transition-shadow"
        />
        {queryText && (
          <button
            type="button"
            onClick={() => {
              setQueryText('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#7A6F62] dark:text-[#96A0B8] hover:bg-[#F2ECE1] dark:hover:bg-[#273047] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div
          role="listbox"
          aria-label="Search results"
          className="absolute z-40 left-0 right-0 mt-2 rounded-2xl bg-white dark:bg-[#1C2233] border border-[#DDD3C3] dark:border-[#2E3854] shadow-xl overflow-hidden max-h-[360px] overflow-y-auto custom-scrollbar"
        >
          {matches.length === 0 ? (
            <div className="px-4 py-5 text-center text-sm text-[#6B6257] dark:text-[#A5AEC2]">
              No items found matching "{queryText}". Try a shorter keyword or room name.
            </div>
          ) : (
            <div className="divide-y divide-[#EFE8DC] dark:divide-[#283148]">
              {matches.map((m) => {
                const photo = m.item.photoId ? photosById[m.item.photoId] : undefined;
                return (
                  <button
                    key={m.item.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handlePick(m);
                    }}
                    className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#F7F2E8] dark:hover:bg-[#242C42] transition-colors min-h-[56px] cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {photo?.dataUrl ? (
                        <img
                          src={photo.dataUrl}
                          alt={m.item.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-xl object-cover shrink-0 border border-[#E4DBCD] dark:border-[#343F5E]"
                        />
                      ) : (
                        <ItemIconBadge name={m.item.name} keywords={m.item.keywords} size="sm" />
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#231F1C] dark:text-[#F4EFE6] truncate">
                          {m.item.name}
                          {m.item.isSample && (
                            <span className="ml-2 text-[11px] font-normal text-[#7B7165] dark:text-[#9AA3B8]">
                              · Sample
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#2E6B5E] dark:text-amber-300 font-medium truncate">
                          {m.room.name} → {m.furniture.name} → {m.compartment.label}
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6B6257] dark:text-[#A5AEC2] whitespace-nowrap shrink-0">
                      Open drawer
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
