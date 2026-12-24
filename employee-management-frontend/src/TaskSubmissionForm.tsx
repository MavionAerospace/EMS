
import { useState } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';
import {
  UploadCloud,
  FileText,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

interface Props {
  task: any;
  onSubmitted: () => void;
  onCancel: () => void;
}

export default function TaskSubmissionForm({
  task,
  onSubmitted,
  onCancel,
}: Props) {
  const { token } = useAuth();

  const isGroup = (task.assignees?.length || 0) > 1;

  const [summary, setSummary] = useState('');
  const [workCompleted, setWorkCompleted] = useState('');
  const [challenges, setChallenges] = useState('');
  const [contributions, setContributions] = useState(
    (task.assignees || []).map((a: any) => ({
      employeeId: a.employee.id,
      employeeName: a.employee.fullName,
      work: '',
    }))
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const updateContribution = (
    employeeId: string,
    work: string
  ) => {
    setContributions((prev: any[]) =>
      prev.map(member =>
        member.employeeId === employeeId
          ? { ...member, work }
          : member
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!summary.trim() || !workCompleted.trim()) {
      setError('Please complete the required fields.');
      return;
    }

    if (
      isGroup &&
      contributions.some((member: any) => !member.work.trim())
    ) {
      setError('Please provide each team member contribution.');
      return;
    }

    try {
      setLoading(true);

      await axios.post(
        `/api/tasks/${task.id}/submit`,
        {
          summary,
          workCompleted,
          challenges,
          contributions: isGroup ? contributions : [],
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      onSubmitted();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        'Unable to submit the task.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-6 max-w-2xl mx-auto">

      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">
          Submit Task
        </h2>

        <p className="text-sm text-slate-500 mt-1">
          {task.title}
        </p>

        <span className="inline-block mt-3 text-xs font-bold px-3 py-1 rounded-full bg-orange-100 text-orange-700">
          {isGroup ? 'Group Task' : 'Individual Task'}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            Task Completion Summary *
          </label>

          <textarea
            required
            rows={3}
            value={summary}
            onChange={e => setSummary(e.target.value)}
            placeholder="Briefly explain the overall result of the task..."
            className="w-full border border-slate-200 rounded-xl p-3 text-sm outline-none focus:ring-2 focus:ring-orange-400"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            Work Completed *
          </label>

          <textarea
            required
            rows={5}
            value={workCompleted}
            onChange={e => setWorkCompleted(e.target.value)}
            placeholder="Describe the work completed, steps taken and final outcome..."
            className="w-full border border-slate-200 rounded-xl p-3 text-sm outline-none focus:ring-2 focus:ring-orange-400"
          />
        </div>

        {isGroup && (
          <div className="border border-orange-200 bg-orange-50/50 rounded-xl p-4">
            <h3 className="font-bold text-slate-800 mb-1">
              Individual Contributions
            </h3>

            <p className="text-xs text-slate-500 mb-4">
              Record the work performed by each team member.
            </p>

            {contributions.map((member: any) => (
              <div key={member.employeeId} className="mb-4">
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  {member.employeeName}
                </label>

                <textarea
                  rows={2}
                  required
                  value={member.work}
                  onChange={e =>
                    updateContribution(
                      member.employeeId,
                      e.target.value
                    )
                  }
                  placeholder="Describe this member's contribution..."
                  className="w-full bg-white border border-slate-200 rounded-lg p-3 text-sm outline-none focus:ring-2 focus:ring-orange-400"
                />
              </div>
            ))}
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            Challenges Faced (Optional)
          </label>

          <textarea
            rows={3}
            value={challenges}
            onChange={e => setChallenges(e.target.value)}
            placeholder="Mention any challenges or blockers..."
            className="w-full border border-slate-200 rounded-xl p-3 text-sm outline-none focus:ring-2 focus:ring-orange-400"
          />
        </div>

        <div className="border border-dashed border-slate-300 rounded-xl p-5 text-center">
          <UploadCloud className="mx-auto text-orange-500 mb-2" size={28} />

          <p className="text-sm font-semibold text-slate-700">
            Supporting Documents
          </p>

          <p className="text-xs text-slate-500 mt-1">
            File attachment integration can be added next.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm flex gap-2">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-3 rounded-xl border border-slate-200 font-semibold text-slate-600"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={loading}
            className="flex-1 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <CheckCircle size={18} />
            {loading ? 'Submitting...' : 'Submit for Approval'}
          </button>
        </div>

      </form>
    </div>
  );
}
