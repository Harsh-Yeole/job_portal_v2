import { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  GraduationCap,
  Loader2,
  Search,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ConnectionActionButtons } from '@/components/ConnectionActionButtons';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { getApiErrorMessage } from '@/lib/error';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  useDeleteConnectionMutation,
  useGetConnectionsQuery,
  useGetPendingRequestsQuery,
  useRespondToRequestMutation,
} from '@/store/connectionsApi';
import { useSearchUsersQuery } from '@/store/usersApi';

const PAGE_SIZE = 20;

export function NetworkPage() {
  const [activeTab, setActiveTab] = useState<'discover' | 'connections'>('discover');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data: requestsData, isLoading: requestsLoading } =
    useGetPendingRequestsQuery();
  const {
    data: searchData,
    isLoading: searchLoading,
    isFetching: searchFetching,
    error: searchError,
  } = useSearchUsersQuery({
    q: debouncedQuery,
    page,
    limit: PAGE_SIZE,
  });
  const {
    data: connectionsData,
    isLoading: connectionsLoading,
    error: connectionsError,
  } = useGetConnectionsQuery();

  const [respondToRequest] = useRespondToRequestMutation();
  const [deleteConnection] = useDeleteConnectionMutation();

  const requests = requestsData?.data.requests ?? [];
  const people = searchData?.data.users ?? [];
  const totalPeople = searchData?.data.total ?? 0;
  const connections = connectionsData?.data.connections ?? [];

  async function handleInvitation(id: string, action: 'ACCEPT' | 'IGNORE') {
    setBusyId(id);
    try {
      await respondToRequest({ id, action }).unwrap();
      toast.success(
        action === 'ACCEPT' ? 'Connection accepted!' : 'Invitation ignored'
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to respond to invitation'));
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemoveConnection(connectionId: string) {
    setBusyId(connectionId);
    try {
      await deleteConnection(connectionId).unwrap();
      toast.success('Connection removed');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to remove connection'));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Network &amp; People</h1>
        <p className="text-sm text-muted-foreground">
          Manage invitations, discover students and recruiters, and grow your
          connections.
        </p>
      </div>

      {/* Incoming Invitations */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">
              Invitations{' '}
              {requests.length > 0 && (
                <Badge className="ml-2">{requests.length}</Badge>
              )}
            </CardTitle>
          </div>
          <CardDescription>
            People who want to connect with you.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {requestsLoading && <Skeleton className="h-16 w-full" />}

          {!requestsLoading && requests.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No pending invitations right now.
            </p>
          )}

          {!requestsLoading && requests.length > 0 && (
            <div className="divide-y">
              {requests.map((req) => {
                const isBusy = busyId === req.id;
                const subtext = [req.requester.company, req.requester.college]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <div
                    key={req.id}
                    className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <Link to={`/profile/${req.requester.id}`}>
                        <UserAvatar
                          name={req.requester.name}
                          photoUrl={req.requester.photoUrl}
                          size="md"
                        />
                      </Link>
                      <div>
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/profile/${req.requester.id}`}
                            className="font-semibold hover:text-primary hover:underline"
                          >
                            {req.requester.name}
                          </Link>
                          <Badge variant="secondary" className="text-[10px]">
                            {req.requester.role}
                          </Badge>
                        </div>
                        {subtext && (
                          <p className="text-xs text-muted-foreground">{subtext}</p>
                        )}
                        <p className="text-[11px] text-muted-foreground">
                          Requested {formatDate(req.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleInvitation(req.id, 'ACCEPT')}
                      >
                        {isBusy ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Check className="size-3.5" />
                        )}
                        <span>Accept</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => handleInvitation(req.id, 'IGNORE')}
                      >
                        <X className="size-3.5" />
                        <span>Ignore</span>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b pb-2">
        <Button
          variant={activeTab === 'discover' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setActiveTab('discover')}
          className={cn(activeTab !== 'discover' && 'text-muted-foreground')}
        >
          <Search className="size-4" />
          <span>People Search</span>
        </Button>

        <Button
          variant={activeTab === 'connections' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setActiveTab('connections')}
          className={cn(activeTab !== 'connections' && 'text-muted-foreground')}
        >
          <Users className="size-4" />
          <span>My Connections ({connections.length})</span>
        </Button>
      </div>

      {activeTab === 'discover' && (
        <div className="space-y-4">
          <div className="relative max-w-xl">
            <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, college, company, bio, role, or interests..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-9"
            />
          </div>

          {searchLoading && (
            <div className="grid gap-4 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Card key={idx}>
                  <CardHeader>
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-4 w-56" />
                  </CardHeader>
                </Card>
              ))}
            </div>
          )}

          {searchError && (
            <Card className="border-destructive/40">
              <CardHeader>
                <CardTitle className="text-base">Search failed</CardTitle>
                <CardDescription>
                  {getApiErrorMessage(searchError, 'Could not search users')}
                </CardDescription>
              </CardHeader>
            </Card>
          )}

          {!searchLoading && !searchError && people.length === 0 && (
            <Card className="border-dashed">
              <CardHeader className="text-center">
                <CardTitle className="text-base">No people found</CardTitle>
                <CardDescription>
                  Try searching with a different name, college, company, or skill.
                </CardDescription>
              </CardHeader>
            </Card>
          )}

          {!searchLoading && !searchError && people.length > 0 && (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                {people.map((person) => (
                  <Card key={person.id} className="flex flex-col justify-between">
                    <CardHeader className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <Link to={`/profile/${person.id}`}>
                            <UserAvatar
                              name={person.name}
                              photoUrl={person.photoUrl}
                              size="md"
                            />
                          </Link>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                to={`/profile/${person.id}`}
                                className="font-semibold hover:text-primary hover:underline"
                              >
                                {person.name}
                              </Link>
                              <Badge variant="secondary" className="text-[10px]">
                                {person.role}
                              </Badge>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground">
                              {person.college && (
                                <span className="inline-flex items-center gap-1">
                                  <GraduationCap className="size-3.5" />
                                  {person.college}
                                </span>
                              )}
                              {person.company && (
                                <span className="inline-flex items-center gap-1">
                                  <Building2 className="size-3.5" />
                                  {person.company}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {person.bio && (
                        <p className="line-clamp-2 text-xs text-muted-foreground">
                          {person.bio}
                        </p>
                      )}

                      {person.interests.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {person.interests.slice(0, 5).map((interest) => (
                            <Badge
                              key={interest}
                              variant="outline"
                              className="text-[11px] font-normal"
                            >
                              {interest}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </CardHeader>

                    <CardFooter className="pt-0">
                      <ConnectionActionButtons
                        targetUserId={person.id}
                        connectionStatus={person.connectionStatus}
                        connectionId={person.connectionId}
                      />
                    </CardFooter>
                  </Card>
                ))}
              </div>

              {totalPeople > PAGE_SIZE && (
                <div className="flex items-center justify-between pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1 || searchFetching}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    Page {page} of {Math.ceil(totalPeople / PAGE_SIZE)}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page * PAGE_SIZE >= totalPeople || searchFetching}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {activeTab === 'connections' && (
        <div className="space-y-4">
          {connectionsLoading && <Skeleton className="h-24 w-full" />}

          {connectionsError && (
            <Card className="border-destructive/40">
              <CardHeader>
                <CardTitle className="text-base">
                  Failed to load connections
                </CardTitle>
                <CardDescription>
                  {getApiErrorMessage(connectionsError, 'Could not fetch connections')}
                </CardDescription>
              </CardHeader>
            </Card>
          )}

          {!connectionsLoading && !connectionsError && connections.length === 0 && (
            <Card className="border-dashed">
              <CardHeader className="text-center">
                <CardTitle className="text-base">No connections yet</CardTitle>
                <CardDescription>
                  Switch to People Search to connect with students and recruiters.
                </CardDescription>
              </CardHeader>
              <CardFooter className="justify-center">
                <Button variant="outline" onClick={() => setActiveTab('discover')}>
                  Find People
                </Button>
              </CardFooter>
            </Card>
          )}

          {!connectionsLoading && !connectionsError && connections.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {connections.map((item) => {
                const isBusy = busyId === item.connectionId;
                const subtext = [item.user.company, item.user.college]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <Card key={item.connectionId}>
                    <CardHeader className="flex flex-row items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Link to={`/profile/${item.user.id}`}>
                          <UserAvatar
                            name={item.user.name}
                            photoUrl={item.user.photoUrl}
                            size="md"
                          />
                        </Link>
                        <div>
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/profile/${item.user.id}`}
                              className="font-semibold hover:text-primary hover:underline"
                            >
                              {item.user.name}
                            </Link>
                            <Badge variant="secondary" className="text-[10px]">
                              {item.user.role}
                            </Badge>
                          </div>
                          {subtext && (
                            <p className="text-xs text-muted-foreground">{subtext}</p>
                          )}
                          <p className="text-[11px] text-muted-foreground">
                            Connected {formatDate(item.connectedAt)}
                          </p>
                        </div>
                      </div>

                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => handleRemoveConnection(item.connectionId)}
                      >
                        {isBusy ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <UserMinus className="size-3.5" />
                        )}
                        <span>Remove</span>
                      </Button>
                    </CardHeader>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
