import React, { useState, useEffect, useMemo } from 'react';
import { 
  Typography, Box, CircularProgress, TextField, Alert
} from '@mui/material';
import NotificationCard from '../components/NotificationCard';
import { fetchNotifications } from '../lib/api';
import { Log } from '../lib/logger';

// static weights for importance
const TYPE_WEIGHTS = {
  "Placement": 3,
  "Result": 2,
  "Event": 1
};

export default function PriorityInbox() {
  const [allNotifs, setAllNotifs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [limitN, setLimitN] = useState(10); // default to top 10
  
  const [viewedIds, setViewedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('viewedNotifications') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('viewedNotifications', JSON.stringify(viewedIds));
  }, [viewedIds]);

  useEffect(() => {
    const fetchBatch = async () => {
      setIsLoading(true);
      await Log("frontend", "info", "page", `Loading Priority Inbox`);
      
      // we grab a big chunk of notifs so we can sort them locally
      // since the api doesn't sort by our custom logic yet
      const data = await fetchNotifications({ limit: 100 }); 
      setAllNotifs(data);
      setIsLoading(false);
    };

    fetchBatch();
  }, []);

  // crunch the numbers whenever notifs, viewed state, or limit changes
  const topNotifications = useMemo(() => {
    // ignore stuff we already looked at
    const unread = allNotifs.filter(n => !viewedIds.includes(n.ID));
    
    return [...unread].sort((a, b) => {
      const wA = TYPE_WEIGHTS[a.Type] || 0;
      const wB = TYPE_WEIGHTS[b.Type] || 0;

      // if one is strictly more important, put it first
      if (wA !== wB) return wB - wA;

      // tie-breaker: newest first
      return new Date(b.Timestamp).getTime() - new Date(a.Timestamp).getTime();
    }).slice(0, limitN); // chop off the rest
  }, [allNotifs, viewedIds, limitN]);

  const onCardClick = (id) => {
    if (!viewedIds.includes(id)) {
      setViewedIds(prev => [...prev, id]);
      Log("frontend", "info", "component", `Checked out priority notif ${id}`);
    }
  };

  const handleLimitChange = (e) => {
    const num = parseInt(e.target.value, 10);
    // keep it sane between 1 and 50
    if (!isNaN(num) && num > 0) {
      setLimitN(num);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" component="h1" fontWeight="bold">
          Priority Inbox
        </Typography>
        <TextField 
          label="Show Top N" 
          type="number" 
          size="small" 
          value={limitN} 
          onChange={handleLimitChange}
          sx={{ width: 120 }}
          InputProps={{ inputProps: { min: 1, max: 50 } }}
        />
      </Box>
      
      <Alert severity="info" sx={{ mb: 3 }}>
        Showing top {limitN} unread alerts. (Placement &gt; Result &gt; Event).
      </Alert>

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      ) : topNotifications.length === 0 ? (
        <Typography color="text.secondary" align="center" sx={{ mt: 4 }}>
          All caught up! No priority notifications waiting for you.
        </Typography>
      ) : (
        <Box>
          {topNotifications.map((item) => (
            <NotificationCard 
              key={item.ID} 
              notification={item} 
              isViewed={false} // priority inbox only shows unread anyway
              onClick={() => onCardClick(item.ID)}
            />
          ))}
        </Box>
      )}
    </Box>
  );
}
