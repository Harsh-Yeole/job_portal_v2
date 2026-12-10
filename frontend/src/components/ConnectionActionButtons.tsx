import { Check, Clock, Loader2, UserMinus, UserPlus, X } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getApiErrorMessage } from '@/lib/error';
import {
  useDeleteConnectionMutation,
  useRespondToRequestMutation,
  useSendConnectionRequestMutation,
} from '@/store/connectionsApi';
import type { ConnectionRelationStatus } from '@/types/api';

interface ConnectionActionButtonsProps {
  targetUserId: string;
  connectionStatus: ConnectionRelationStatus;
  connectionId: string | null;
}

export function ConnectionActionButtons({
  targetUserId,
  connectionStatus,
  connectionId,
}: ConnectionActionButtonsProps) {
  const [sendRequest, { isLoading: isSending }] =
    useSendConnectionRequestMutation();
  const [respondToRequest, { isLoading: isResponding }] =
    useRespondToRequestMutation();
  const [deleteConnection, { isLoading: isDeleting }] =
    useDeleteConnectionMutation();

  const isBusy = isSending || isResponding || isDeleting;

  async function handleConnect() {
    try {
      await sendRequest({ targetUserId }).unwrap();
      toast.success('Connection request sent');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not send connection request'));
    }
  }

  async function handleRespond(action: 'ACCEPT' | 'IGNORE') {
    if (!connectionId) return;
    try {
      await respondToRequest({ id: connectionId, action }).unwrap();
      toast.success(
        action === 'ACCEPT' ? 'Connection accepted' : 'Request ignored'
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update request'));
    }
  }

  async function handleRemoveOrWithdraw(label: 'withdraw' | 'remove') {
    if (!connectionId) return;
    try {
      await deleteConnection(connectionId).unwrap();
      toast.success(
        label === 'withdraw' ? 'Request withdrawn' : 'Connection removed'
      );
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, `Could not ${label} connection`)
      );
    }
  }

  if (connectionStatus === 'NONE') {
    return (
      <Button size="sm" onClick={handleConnect} disabled={isBusy}>
        {isSending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <UserPlus className="size-4" />
        )}
        <span>{isSending ? 'Sending...' : 'Connect'}</span>
      </Button>
    );
  }

  if (connectionStatus === 'PENDING_SENT') {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary" className="gap-1 px-2.5 py-1">
          <Clock className="size-3" />
          <span>Pending</span>
        </Badge>
        <Button
          size="sm"
          variant="outline"
          disabled={isBusy || !connectionId}
          onClick={() => handleRemoveOrWithdraw('withdraw')}
        >
          {isDeleting ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <X className="size-3.5" />
          )}
          <span>Withdraw</span>
        </Button>
      </div>
    );
  }

  if (connectionStatus === 'PENDING_RECEIVED') {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          disabled={isBusy || !connectionId}
          onClick={() => handleRespond('ACCEPT')}
        >
          {isResponding ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Check className="size-3.5" />
          )}
          <span>Accept</span>
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={isBusy || !connectionId}
          onClick={() => handleRespond('IGNORE')}
        >
          <X className="size-3.5" />
          <span>Ignore</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge className="gap-1 bg-emerald-600 px-2.5 py-1 text-white hover:bg-emerald-600">
        <Check className="size-3" />
        <span>Connected</span>
      </Badge>
      <Button
        size="sm"
        variant="outline"
        disabled={isBusy || !connectionId}
        onClick={() => handleRemoveOrWithdraw('remove')}
      >
        {isDeleting ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <UserMinus className="size-3.5" />
        )}
        <span>Remove</span>
      </Button>
    </div>
  );
}
