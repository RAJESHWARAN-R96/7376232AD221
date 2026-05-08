import React, { useState, useEffect } from 'react';
import { 
  Typography, Box, Select, MenuItem, FormControl, InputLabel, 
  CircularProgress, Pagination
} from '@mui/material';
import NotificationCard from '../components/NotificationCard';
import { fetchNotifications } from '../lib/api';
import { Log } from '../lib/logger';

export default function AllNotifications() {
  const [notifs, setNotifs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(10); // keeping limit static for now
  
  // load viewed IDs from local storage so we don't lose them on refresh
  const [viewedIds, setViewedIds] = useState(() => {
    try {
      const saved = localStorage.getItem('viewedNotifications');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return []; // fallback if json parsing fails
    }
  });

  // sync viewedIds back to local storage whenever it changes
  useEffect(() => {
    localStorage.setItem('viewedNotifications', JSON.stringify(viewedIds));
  }, [viewedIds]);

  // main fetch effect
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      await Log("frontend", "info", "page", `Fetching page ${page} of notifs`);
      
      const queryParams = {
        page,
        limit,
        ...(typeFilter && { notification_type: typeFilter }) // only add filter if it's set
      };
      
      const data = await fetchNotifications(queryParams);
      setNotifs(data);
      setLoading(false);
    };

    fetchData();
  }, [typeFilter, page, limit]);

  const onFilterChange = (e) => {
    setTypeFilter(e.target.value);
    setPage(1); // reset to first page when filtering
  };

  const onCardClick = (id) => {
    // only add it if we haven't seen it yet
    if (!viewedIds.includes(id)) {
      setViewedIds(prev => [...prev, id]);
      Log("frontend", "info", "component", `Clicked on notif ${id}`);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" component="h1" fontWeight="bold">
          All Notifications
        </Typography>
        
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel id="type-filter-label">Filter by Type</InputLabel>
          <Select
            labelId="type-filter-label"
            value={typeFilter}
            label="Filter by Type"
            onChange={onFilterChange}
          >
            <MenuItem value=""><em>Everything</em></MenuItem>
            <MenuItem value="Placement">Placement</MenuItem>
            <MenuItem value="Result">Result</MenuItem>
            <MenuItem value="Event">Event</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      ) : notifs.length === 0 ? (
        <Typography color="text.secondary" align="center" sx={{ mt: 4 }}>
          Looks pretty empty here! No notifications found.
        </Typography>
      ) : (
        <Box>
          {notifs.map((item) => (
            <NotificationCard 
              key={item.ID} 
              notification={item} 
              isViewed={viewedIds.includes(item.ID)}
              onClick={() => onCardClick(item.ID)}
            />
          ))}
          
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4, mb: 4 }}>
             {/* Mocking 10 pages total since API doesn't tell us the total count in the prompt */}
            <Pagination 
              count={10} 
              page={page} 
              onChange={(_, val) => setPage(val)} 
              color="primary" 
            />
          </Box>
        </Box>
      )}
    </Box>
  );
}
