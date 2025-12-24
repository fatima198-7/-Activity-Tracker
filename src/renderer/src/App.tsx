import { useEffect, useState } from 'react'

interface Task {
  id: string
  title: string
  completed: boolean
}

function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [text, setText] = useState('')
  const [usage, setUsage] = useState(0)

  // Load tasks
  useEffect(() => {
    const saved = localStorage.getItem('tasks')
    if (saved) setTasks(JSON.parse(saved))
  }, [])

  // Save tasks
  useEffect(() => {
    localStorage.setItem('tasks', JSON.stringify(tasks))
  }, [tasks])

  // Get usage
  useEffect(() => {
    window.api.getUsage().then(setUsage)
  }, [])

  const addTask = () => {
    if (!text.trim()) return
    setTasks([
      ...tasks,
      {
        id: crypto.randomUUID(),
        title: text,
        completed: false
      }
    ])
    setText('')
  }

  const toggleTask = (id: string) => {
    setTasks(tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)))
  }

  const deleteTask = (id: string) => {
    setTasks(tasks.filter((t) => t.id !== id))
  }

  return (
    <>
      <h2 className="h2">Task Manager</h2>
      <div className="input-container">
        <input
          className="input-c"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="New task"
        />
        <button className="addbtn" onClick={addTask}>
          Add
        </button>
      </div>

      <ul className="ui">
        {tasks.map((task) => (
          <li className="liItem" key={task.id}>
            <div className="left">
              <input
                type="checkbox"
                className="linput"
                checked={task.completed}
                onChange={() => toggleTask(task.id)}
              />
              <span>{task.title}</span>
            </div>

            <button className="delete" onClick={() => deleteTask(task.id)}>
              Delete
            </button>
          </li>
        ))}
      </ul>

      {/* <hr /> */}

      <div className="time">
        <h3>App Usage</h3>
        <p>{Math.floor(usage / 1000)} seconds</p>
      </div>
    </>
  )
}

export default App
